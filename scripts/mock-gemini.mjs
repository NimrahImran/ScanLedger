// Offline stand-in for the Gemini API, for UI tests without a key. It answers every extraction with
// the saved data of the sample whose image size matches, and can simulate busy models.
import { SAMPLES } from '../src/data/samples.js';

export function installMockGemini() {
  const real = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (!u.includes('generativelanguage.googleapis.com')) return real(url, opts);
    if (u.includes('/models?')) return new Response(JSON.stringify({ models: [{ name: 'models/gemini-3.5-flash', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] }] }), { status: 200 });
    calls += 1;
    // MOCK_BUSY=1: the first model is always busy, to exercise the fallback.
    if (process.env.MOCK_BUSY && u.includes('gemini-3.5-flash:')) return new Response(JSON.stringify({ error: { message: 'Resource exhausted (quota)' } }), { status: 429 });
    const body = JSON.parse(opts.body || '{}');
    const parts = body.contents?.[0]?.parts || [];
    const img = parts.find((p) => p.inlineData)?.inlineData?.data || '';
    // pick a sample by a stable hash of the image length
    // documents are answered in the order the samples are listed (tests click them in that order)
    const s = SAMPLES[(calls - 1) % SAMPLES.length];
    const order = ['grocery', 'restaurant', 'invoice', 'fuel'];
    const hint = order.find((k) => (process.env.MOCK_SAMPLE || '').includes(k));
    const pick = hint ? SAMPLES[order.indexOf(hint)] : s;
    await new Promise((r) => setTimeout(r, 900));
    const text = JSON.stringify({ is_document: true, ...pick.saved });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] }), { status: 200 });
  };
  return () => calls;
}
