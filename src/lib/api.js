// Talks to the serverless API. Every error comes back as { error, code } in plain English.

export async function extract({ mime, data }, signal) {
  let r;
  try {
    r = await fetch('/api/extract', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mime, file: data }), signal });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw Object.assign(new Error('Could not reach the server. Check your internet connection.'), { code: 'NETWORK' });
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong.'), { code: j.code || `HTTP_${r.status}`, status: r.status });
  return j;
}

export async function health(models = false) {
  try {
    const r = await fetch(`/api/health${models ? '?models=1' : ''}`, { cache: 'no-store' });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}
