// GET /api/health  Reports which features are switched on. Never returns secrets.
// ?models=1 also lists the model fallback chain in the order it is tried.
import { hasKey, listModels, orderModels, extractDocument } from './_lib/gemini.js';
import { normalizeReceipt, checkReceipt } from '../shared/receipt.js';
import { inboxConfigured } from './_lib/inbox.js';
import { send, rateLimited } from './_lib/http.js';

const SAMPLES = ['grocery-karachi', 'restaurant-dubai', 'invoice-design-studio', 'fuel-karachi'];

export default async function handler(req, res) {
  const out = {
    status: 'ok',
    ai: hasKey(),
    inbox: inboxConfigured() && Boolean(process.env.INBOX_PASSWORD),
    version: (process.env.VERCEL_GIT_COMMIT_SHA || 'dev').slice(0, 12),
    time: new Date().toISOString(),
  };
  if (out.ai && req.query?.models === '1') out.models = orderModels(await listModels());
  // ?selftest=<sample id> reads one of the site's own sample receipts with the live AI (rate limited).
  const sample = SAMPLES.find((s) => s === req.query?.selftest);
  if (out.ai && sample && !rateLimited(req, 'selftest', 8, 10 * 60_000)) {
    const t0 = Date.now();
    const attempts = [];
    try {
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const img = await fetch(`https://${host}/samples/${sample}.jpg`);
      const data = Buffer.from(await img.arrayBuffer()).toString('base64');
      const r = await extractDocument(data, 'image/jpeg', { attempts });
      const receipt = normalizeReceipt(r.data);
      out.selftest = { ok: true, sample, model: r.model, ms: Date.now() - t0, receipt, check: checkReceipt(receipt), attempts };
    } catch (err) {
      out.selftest = { ok: false, sample, error: String(err.message || err).slice(0, 300), attempts };
    }
  }
  send(res, 200, out);
}
