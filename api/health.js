// GET /api/health  Reports which features are switched on. Never returns secrets.
// ?models=1 also lists the model fallback chain in the order it is tried.
import { hasKey, listModels, orderModels } from './_lib/gemini.js';
import { inboxConfigured } from './_lib/inbox.js';
import { send } from './_lib/http.js';

export default async function handler(req, res) {
  const out = {
    status: 'ok',
    ai: hasKey(),
    inbox: inboxConfigured() && Boolean(process.env.INBOX_PASSWORD),
    version: (process.env.VERCEL_GIT_COMMIT_SHA || 'dev').slice(0, 12),
    time: new Date().toISOString(),
  };
  if (out.ai && req.query?.models === '1') out.models = orderModels(await listModels());
  send(res, 200, out);
}
