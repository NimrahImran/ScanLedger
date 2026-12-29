// POST /api/contact  { name, email, service, message, website (hidden field: bots fill it) }
// Saves the message to the owner's private inbox (/inbox). Nothing is emailed from here and no
// address of the owner appears in the code: she opens the inbox and replies from her own mail.
import { send, readJson, rateLimited, onlyMethod } from './_lib/http.js';
import { saveMessage, inboxConfigured } from './_lib/inbox.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContact(b) {
  const name = String(b?.name || '').trim();
  const email = String(b?.email || '').trim();
  const message = String(b?.message || '').trim();
  const service = String(b?.service || '').trim().slice(0, 80);
  if (name.length < 2 || name.length > 80) return { error: 'Enter your name.' };
  if (!EMAIL.test(email) || email.length > 120) return { error: 'Enter a valid email address.' };
  if (message.length < 10 || message.length > 4000) return { error: 'Write a message of at least 10 characters.' };
  return { name, email, message, service };
}

export default async function handler(req, res) {
  if (!onlyMethod(req, res, 'POST')) return;
  if (rateLimited(req, 'contact', 5, 10 * 60_000)) return send(res, 429, { error: 'Too many messages. Please try again later.' });
  let body;
  try { body = await readJson(req, 20_000); } catch { return send(res, 400, { error: 'Invalid request.' }); }
  if (body?.website) return send(res, 200, { ok: true });
  const v = validateContact(body);
  if (v.error) return send(res, 400, { error: v.error });
  if (!inboxConfigured()) return send(res, 503, { error: 'The contact form is not configured yet.' });
  try {
    await saveMessage({ name: v.name, email: v.email, service: v.service, message: v.message });
    return send(res, 200, { ok: true });
  } catch {
    return send(res, 502, { error: 'Your message could not be sent right now. Please try again.' });
  }
}
