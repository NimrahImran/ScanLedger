// POST /api/extract  { file: base64 (no data: prefix), mime: "image/jpeg" | "image/png" | "image/webp" | "application/pdf", name? }
// Reads one receipt, bill or invoice with a Gemini vision model (with automatic fallback) and returns
// { receipt, check, model, attempts, ms }. Nothing is stored: the file lives only in this request.
import { extractDocument, hasKey, GeminiError } from './_lib/gemini.js';
import { send, readJson, rateLimited, onlyMethod } from './_lib/http.js';
import { normalizeReceipt, checkReceipt } from '../shared/receipt.js';

const MIMES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_BODY = 4_400_000; // Vercel accepts up to 4.5 MB per request

export default async function handler(req, res) {
  if (!onlyMethod(req, res, 'POST')) return;
  if (!hasKey()) return send(res, 503, { error: 'The AI reader is not switched on yet.', code: 'NO_KEY' });
  if (rateLimited(req, 'extract', 30, 10 * 60_000)) return send(res, 429, { error: 'Too many documents in a short time. Please wait a few minutes.', code: 'RATE' });

  let body;
  try { body = await readJson(req, MAX_BODY); } catch (e) {
    return send(res, e.status === 413 ? 413 : 400, { error: e.status === 413 ? 'This file is too large. Use a file under 3 MB.' : 'Invalid request.' });
  }
  const mime = MIMES.includes(body?.mime) ? body.mime : null;
  const file = typeof body?.file === 'string' ? body.file.replace(/^data:[^,]+,/, '') : '';
  if (!mime) return send(res, 415, { error: 'Use a JPG, PNG, WEBP or PDF file.' });
  if (file.length < 200 || !/^[A-Za-z0-9+/=]+$/.test(file.slice(0, 400))) return send(res, 400, { error: 'The file could not be read.' });

  const t0 = Date.now();
  const attempts = [];
  try {
    const { model, data } = await extractDocument(file, mime, { attempts });
    if (data?.is_document === false) {
      return send(res, 422, { error: 'This does not look like a receipt, bill or invoice.', code: 'NOT_DOCUMENT', model, attempts });
    }
    const receipt = normalizeReceipt(data);
    const check = checkReceipt(receipt);
    return send(res, 200, { receipt, check, model, attempts, ms: Date.now() - t0 });
  } catch (err) {
    const busy = err instanceof GeminiError && err.status === 429;
    return send(res, busy ? 429 : 502, {
      error: busy ? 'Every AI model is busy right now.' : 'The AI could not read this document.',
      code: busy ? 'BUSY' : 'FAILED',
      attempts,
    });
  }
}
