// Gemini vision client with automatic model fallback.
// The key lives only in the GEMINI_API_KEY environment variable and never reaches the browser.
// Order: the newest Gemini Flash models first, then Flash-Lite, then Gemma (a separate free quota).
// A model that is busy (429), missing (404) or down (5xx) is put on a 10-minute cooldown and the
// next one is tried at once, so one busy model never stops an extraction.

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const STATIC_MODELS = [
  'gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-flash-latest',
  'gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-flash-lite-latest',
  'gemma-3-27b-it', 'gemma-3-12b-it',
];

export const hasKey = () => Boolean(process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY_2);
const keys = () => [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_2].filter(Boolean);
export const isGemma = (m) => /^gemma-/.test(m);

export class GeminiError extends Error {
  constructor(message, status, retryable) {
    super(message);
    this.status = status;
    this.retryable = retryable;
  }
}

async function call(path, body, { signal, key } = {}) {
  const res = await fetch(`${BASE}/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key || keys()[0] || '' },
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });
  if (!res.ok) {
    let msg = `request failed (${res.status})`;
    try { msg = (await res.json())?.error?.message || msg; } catch { /* not JSON */ }
    throw new GeminiError(msg, res.status, [400, 403, 404, 429, 500, 502, 503, 504].includes(res.status));
  }
  return res.json();
}

const versionOf = (name) => Number((name.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);

export function rankModels(names) {
  const flash = names.filter((n) => /^gemini-\d+(\.\d+)?-flash$/.test(n)).sort((a, b) => versionOf(b) - versionOf(a));
  const lite = names.filter((n) => /^gemini-\d+(\.\d+)?-flash-lite$/.test(n)).sort((a, b) => versionOf(b) - versionOf(a));
  const gemma = names.filter((n) => /^gemma-3-(27|12)b-it$/.test(n)).sort((a, b) => b.localeCompare(a));
  return [...flash.slice(0, 2), ...lite.slice(0, 2), ...gemma];
}

let cache = null;
export async function listModels() {
  if (cache && Date.now() - cache.at < 60 * 60 * 1000) return cache.models;
  let found = [];
  try {
    const data = await call('models?pageSize=200');
    found = rankModels((data.models || [])
      .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
      .map((m) => m.name.replace(/^models\//, '')));
  } catch { /* restricted key: use the known names */ }
  const models = [...new Set([process.env.GEMINI_MODEL, ...found, ...STATIC_MODELS].filter(Boolean))];
  cache = { at: Date.now(), models };
  return models;
}

const cooldown = new Map();
let lastGood = null;
const COOLDOWN_MS = 10 * 60 * 1000;

export function orderModels(list) {
  const now = Date.now();
  const ready = list.filter((m) => !(cooldown.get(m) > now));
  const cold = list.filter((m) => cooldown.get(m) > now);
  if (lastGood && ready.includes(lastGood)) { ready.splice(ready.indexOf(lastGood), 1); ready.unshift(lastGood); }
  return [...ready, ...cold];
}

// What the model must return. Numbers stay numbers; anything not printed on the document is null.
const SCHEMA = {
  type: 'OBJECT',
  properties: {
    is_document: { type: 'BOOLEAN' },
    document_type: { type: 'STRING', enum: ['receipt', 'invoice', 'bill', 'other'] },
    vendor_name: { type: 'STRING', nullable: true },
    vendor_address: { type: 'STRING', nullable: true },
    vendor_tax_id: { type: 'STRING', nullable: true },
    invoice_number: { type: 'STRING', nullable: true },
    date: { type: 'STRING', nullable: true },
    currency: { type: 'STRING', nullable: true },
    category: { type: 'STRING', enum: ['Groceries', 'Dining', 'Fuel & Transport', 'Utilities', 'Shopping', 'Office & Supplies', 'Travel & Lodging', 'Health', 'Services', 'Other'] },
    payment_method: { type: 'STRING', nullable: true },
    line_items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          description: { type: 'STRING' },
          quantity: { type: 'NUMBER', nullable: true },
          unit_price: { type: 'NUMBER', nullable: true },
          amount: { type: 'NUMBER', nullable: true },
        },
        required: ['description'],
      },
    },
    subtotal: { type: 'NUMBER', nullable: true },
    discount: { type: 'NUMBER', nullable: true },
    tax_label: { type: 'STRING', nullable: true },
    tax_rate: { type: 'NUMBER', nullable: true },
    tax_amount: { type: 'NUMBER', nullable: true },
    service_charge: { type: 'NUMBER', nullable: true },
    tip: { type: 'NUMBER', nullable: true },
    total: { type: 'NUMBER', nullable: true },
    language: { type: 'STRING', nullable: true },
  },
  required: ['is_document', 'document_type', 'category', 'line_items'],
};

export const PROMPT = `You read receipts, bills and invoices for a bookkeeping app. Extract the data printed on this document.
Rules:
- Copy values exactly as printed. Never invent or estimate a value; use null when it is not printed or not readable.
- Numbers: plain numbers without currency symbols or thousands separators (1,850.00 -> 1850).
- date: the issue/transaction date as YYYY-MM-DD. Receipts from Pakistan, the Gulf and Europe write the day first (12/11/2026 is 12 November 2026).
- currency: a 3-letter ISO code (Rs or PKR -> PKR, AED or Dhs -> AED, SR or SAR -> SAR, $ -> USD) when it is printed or obvious from the address; otherwise null.
- line_items: every purchased item or service line, in order, with quantity, unit_price and amount (the line total). Do not include subtotal, tax, discount, service charge or total rows as items.
- tax: tax_label as printed (GST, VAT, Sales Tax), tax_rate in percent when printed, tax_amount as printed.
- vendor_name: the business that issued the document, not the customer.
- Urdu or Arabic text: keep vendor and item names in their original script; read Urdu/Arabic digits as normal numbers.
- category: the best expense category for the whole document.
- language: the main language of the document (English, Urdu, Arabic, …).
- If the image is not a receipt, bill or invoice, set is_document to false and leave the other fields empty.`;

// Gemma takes no response schema and no system prompt: the instructions and the field list go in the text.
const GEMMA_SUFFIX = `\nReply with only one JSON object (no markdown) with these keys: is_document, document_type, vendor_name, vendor_address, vendor_tax_id, invoice_number, date, currency, category, payment_method, line_items (array of {description, quantity, unit_price, amount}), subtotal, discount, tax_label, tax_rate, tax_amount, service_charge, tip, total, language.`;

const THINKING = [{ thinkingBudget: 0 }, { thinkingLevel: 'low' }, null];
const thinkingFor = new Map();

export function parseJson(text) {
  const t = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try { return JSON.parse(t); } catch { /* fall through */ }
  const a = t.indexOf('{'); const b = t.lastIndexOf('}');
  if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
  throw new GeminiError('model reply was not JSON', 502, true);
}

async function askModel(model, data, mime, signal) {
  const part = { inlineData: { mimeType: mime, data } };
  const answerText = (j) => (j.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
  for (const key of keys()) {
    try {
      if (isGemma(model)) {
        const j = await call(`models/${model}:generateContent`, {
          contents: [{ role: 'user', parts: [{ text: PROMPT + GEMMA_SUFFIX }, part] }],
          generationConfig: { temperature: 0, maxOutputTokens: 4096 },
        }, { signal, key });
        return parseJson(answerText(j));
      }
      let lastErr;
      for (let v = thinkingFor.get(model) ?? 0; v < THINKING.length; v++) {
        const generationConfig = { temperature: 0, maxOutputTokens: 6144, responseMimeType: 'application/json', responseSchema: SCHEMA, ...(THINKING[v] ? { thinkingConfig: THINKING[v] } : {}) };
        try {
          const j = await call(`models/${model}:generateContent`, {
            systemInstruction: { parts: [{ text: PROMPT }] },
            contents: [{ role: 'user', parts: [part, { text: 'Extract this document.' }] }],
            generationConfig,
          }, { signal, key });
          thinkingFor.set(model, v);
          return parseJson(answerText(j));
        } catch (err) {
          lastErr = err;
          if (!(err instanceof GeminiError) || err.status !== 400 || /image|mime|inline|pdf/i.test(err.message)) throw err;
        }
      }
      throw lastErr;
    } catch (err) {
      // A second key (GEMINI_API_KEY_2) is tried only when the first one is out of quota.
      if (err instanceof GeminiError && err.status === 429 && key !== keys().at(-1)) continue;
      throw err;
    }
  }
  throw new GeminiError('no API key', 503, false);
}

const PER_MODEL_MS = 20_000; // a model silent this long counts as down
const STAGGER_MS = 6_000;    // if the current model has not answered by then, the next one starts too

// Reads one document image or PDF. Models are raced: the best one starts first; if it has not answered
// after STAGGER_MS (or fails), the next one starts as well. The first good answer wins; the rest are cancelled.
export async function extractDocument(base64, mime, { deadlineMs = 52_000, attempts = [] } = {}) {
  const order = orderModels(await listModels())
    // Gemma models do not read PDFs: only images go to them.
    .filter((m) => !(mime === 'application/pdf' && isGemma(m)));
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const live = new Map();
    const errors = [];
    let next = 0; let running = 0; let done = false; let stagger = null;
    const finish = (fn, v) => {
      if (done) return;
      done = true; clearTimeout(stagger); clearTimeout(overall);
      for (const c of live.values()) c.abort();
      fn(v);
    };
    const overall = setTimeout(() => fail(), deadlineMs);
    function fail() {
      const busy = errors.some((x) => /quota|429|exhausted|rate|demand/i.test(x));
      finish(reject, new GeminiError(errors.join(' | ') || 'no model answered in time', busy ? 429 : 503, false));
    }
    function launch() {
      clearTimeout(stagger);
      if (done) return;
      if (next >= order.length || Date.now() - start > deadlineMs - 4000) { if (running === 0) fail(); return; }
      const model = order[next++];
      running++;
      const ctl = new AbortController();
      live.set(model, ctl);
      const t0 = Date.now();
      const timer = setTimeout(() => ctl.abort(), PER_MODEL_MS);
      stagger = setTimeout(launch, STAGGER_MS);
      askModel(model, base64, mime, ctl.signal).then((data) => {
        clearTimeout(timer); live.delete(model); running--;
        if (done) return;
        attempts.push({ model, ok: true, ms: Date.now() - t0 });
        lastGood = model; cooldown.delete(model);
        finish(resolve, { model, data, attempts });
      }, (err) => {
        clearTimeout(timer); live.delete(model); running--;
        if (done) return;
        const e = ctl.signal.aborted ? new GeminiError(`no answer within ${Math.round((Date.now() - t0) / 1000)}s`, 504, true) : err;
        attempts.push({ model, ok: false, ms: Date.now() - t0, error: String(e.message).slice(0, 140) });
        errors.push(`${model}: ${String(e.message).slice(0, 140)}`);
        if (e instanceof GeminiError && e.retryable) { cooldown.set(model, Date.now() + COOLDOWN_MS); if (lastGood === model) lastGood = null; }
        else if (!(e instanceof GeminiError)) { /* network or parse problem: try the next model */ }
        launch(); // a failure starts the next model at once
      });
    }
    if (!order.length) return fail();
    launch();
  });
}
