// The last fallback: when every AI model is busy or the AI is switched off, the receipt is read on
// this device with Tesseract OCR, and simple rules find the vendor, date, items and totals.
// It is less accurate than the AI reader, so results are clearly marked "Basic mode".
import { normalizeReceipt, toNumber, normalizeDate } from '../../shared/receipt.js';

let workerPromise = null;
async function worker() {
  if (!workerPromise) {
    workerPromise = import('tesseract.js').then(({ createWorker }) => createWorker('eng'));
  }
  return workerPromise;
}

const AMOUNT = /(-?\(?\d{1,3}(?:[,\s]\d{3})*(?:[.,]\d{1,2})|-?\d+[.,]\d{2})\)?\s*$/;
const SKIP = /(sub\s*total|total|tax|gst|vat|change|cash|card|visa|balance|tender|discount|service|tip|amount due|paid)/i;

export function parseText(text) {
  const lines = text.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const r = { line_items: [], category: 'Other', document_type: /invoice/i.test(text) ? 'invoice' : 'receipt' };
  r.vendor_name = lines.find((l) => /[A-Za-z]{3,}/.test(l) && !/receipt|invoice|tax/i.test(l)) || '';
  const dateLine = lines.find((l) => normalizeDate((l.match(/\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}|\d{1,2}\s*[A-Za-z]{3,}\s*\d{2,4}/) || [''])[0]));
  if (dateLine) r.date = (dateLine.match(/\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}|\d{1,2}\s*[A-Za-z]{3,}\s*\d{2,4}/) || [''])[0];
  if (/\b(rs\.?|pkr)\b/i.test(text)) r.currency = 'PKR';
  else if (/\b(aed|dhs?)\b/i.test(text)) r.currency = 'AED';
  else if (/\b(sar|sr)\b/i.test(text)) r.currency = 'SAR';
  else if (/\$|usd/i.test(text)) r.currency = 'USD';
  const amountOf = (l) => { const m = AMOUNT.exec(l); return m ? toNumber(m[1]) : null; };
  for (const l of lines) {
    const a = amountOf(l);
    if (a === null) continue;
    if (/sub\s*total/i.test(l)) r.subtotal = a;
    else if (/\b(gst|vat|tax)\b/i.test(l)) { r.tax_amount = a; r.tax_label = (l.match(/gst|vat|sales tax|tax/i) || [''])[0].toUpperCase(); const p = l.match(/(\d{1,2}(?:\.\d)?)\s*%/); if (p) r.tax_rate = Number(p[1]); }
    else if (/service/i.test(l)) r.service_charge = a;
    else if (/discount/i.test(l)) r.discount = a;
    else if (/total|amount due|grand/i.test(l)) r.total = a;
    else if (!SKIP.test(l)) {
      const desc = l.replace(AMOUNT, '').replace(/^\d+\s*x?\s*/i, '').trim();
      if (desc.length >= 2 && /[A-Za-z]/.test(desc)) {
        const q = l.match(/^(\d+(?:\.\d+)?)\s*x?\s+/i);
        r.line_items.push({ description: desc, quantity: q ? Number(q[1]) : null, unit_price: null, amount: a });
      }
    }
  }
  return normalizeReceipt(r);
}

export async function readOnDevice(imageDataUrl, onProgress) {
  onProgress?.('Loading the on-device reader…');
  const w = await worker();
  onProgress?.('Reading text on this device…');
  const { data } = await w.recognize(imageDataUrl);
  return parseText(data.text || '');
}
