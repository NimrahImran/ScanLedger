// Shared by the server and the browser: cleans the model's answer into one fixed shape and
// checks the arithmetic, so a wrong total is caught before it reaches a spreadsheet.

export const CATEGORIES = [
  'Groceries', 'Dining', 'Fuel & Transport', 'Utilities', 'Shopping',
  'Office & Supplies', 'Travel & Lodging', 'Health', 'Services', 'Other',
];

const CURRENCY_WORDS = {
  RS: 'PKR', 'RS.': 'PKR', PKR: 'PKR', '₨': 'PKR', AED: 'AED', 'د.إ': 'AED', DHS: 'AED', DH: 'AED',
  SAR: 'SAR', 'ر.س': 'SAR', SR: 'SAR', USD: 'USD', $: 'USD', 'US$': 'USD', EUR: 'EUR', '€': 'EUR',
  GBP: 'GBP', '£': 'GBP', INR: 'INR', '₹': 'INR', QAR: 'QAR', OMR: 'OMR', KWD: 'KWD', BHD: 'BHD',
};

// Turns "1,850.00", "Rs 1850", "(30.00)" or 1850 into a number; returns null when there is none.
export function toNumber(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  let s = String(v).trim();
  if (!s) return null;
  // Urdu/Arabic-Indic digits to Latin
  s = s.replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/\u066B/g, '.').replace(/\u066C/g, ',');
  const negative = /^\(.*\)$/.test(s) || /^-/.test(s);
  s = s.replace(/[^0-9.,]/g, '');
  if (!s) return null;
  // "1.234,56" (European) vs "1,234.56"
  if (/,\d{1,2}$/.test(s) && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(,\d{3})+$/.test(s) || s.includes('.')) s = s.replace(/,/g, '');
  else if (/,\d{1,2}$/.test(s)) s = s.replace(',', '.');
  else s = s.replace(/,/g, '');
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return negative ? -n : n;
}

export const round2 = (n) => (n === null || n === undefined ? null : Math.round(n * 100) / 100);

export function normalizeCurrency(c) {
  if (!c) return '';
  const k = String(c).trim().toUpperCase();
  if (CURRENCY_WORDS[k]) return CURRENCY_WORDS[k];
  return /^[A-Z]{3}$/.test(k) ? k : '';
}

// Accepts 2026-11-12, 12/11/2026, 12-Nov-2026, Nov 12 2026 … and returns YYYY-MM-DD or ''.
export function normalizeDate(d) {
  if (!d) return '';
  const s = String(d).trim();
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s);
  if (m) return valid(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/.exec(s);
  if (m) {
    let y = +m[3]; if (y < 100) y += 2000;
    const a = +m[1]; const b = +m[2];
    // Day first is the norm in Pakistan, the Gulf and Europe; switch only when it cannot be a month.
    return b > 12 ? valid(y, a, b) : valid(y, b, a);
  }
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  m = /(\d{1,2})[\s-]*([A-Za-z]{3,})[\s,.-]*(\d{2,4})/.exec(s);
  if (m) { const mi = months.indexOf(m[2].slice(0, 3).toLowerCase()); let y = +m[3]; if (y < 100) y += 2000; if (mi >= 0) return valid(y, mi + 1, +m[1]); }
  m = /([A-Za-z]{3,})[\s.-]*(\d{1,2})[\s,.-]*(\d{2,4})/.exec(s);
  if (m) { const mi = months.indexOf(m[1].slice(0, 3).toLowerCase()); let y = +m[3]; if (y < 100) y += 2000; if (mi >= 0) return valid(y, mi + 1, +m[2]); }
  return '';
  function valid(y, mo, da) {
    if (y < 1990 || y > 2100 || mo < 1 || mo > 12 || da < 1 || da > 31) return '';
    const dt = new Date(Date.UTC(y, mo - 1, da));
    if (dt.getUTCMonth() !== mo - 1) return '';
    return `${y}-${String(mo).padStart(2, '0')}-${String(da).padStart(2, '0')}`;
  }
}

const text = (v, max = 200) => (v === null || v === undefined ? '' : String(v).replace(/\s+/g, ' ').trim().slice(0, max));

// The one shape every result has, whichever model (or the on-device reader) produced it.
export function normalizeReceipt(raw = {}) {
  const items = Array.isArray(raw.line_items) ? raw.line_items : [];
  const line_items = items.slice(0, 120).map((it) => {
    const quantity = toNumber(it?.quantity);
    const unit_price = toNumber(it?.unit_price);
    let amount = toNumber(it?.amount);
    if (amount === null && quantity !== null && unit_price !== null) amount = round2(quantity * unit_price);
    return { description: text(it?.description, 140), quantity, unit_price: round2(unit_price), amount: round2(amount) };
  }).filter((it) => it.description || it.amount !== null);

  const category = CATEGORIES.find((c) => c.toLowerCase() === String(raw.category || '').toLowerCase()) || 'Other';
  const type = ['receipt', 'invoice', 'bill'].includes(String(raw.document_type).toLowerCase()) ? String(raw.document_type).toLowerCase() : 'receipt';

  return {
    document_type: type,
    vendor_name: text(raw.vendor_name, 120),
    vendor_address: text(raw.vendor_address, 200),
    vendor_tax_id: text(raw.vendor_tax_id, 60),
    invoice_number: text(raw.invoice_number, 60),
    date: normalizeDate(raw.date),
    currency: normalizeCurrency(raw.currency),
    category,
    payment_method: text(raw.payment_method, 40),
    line_items,
    subtotal: round2(toNumber(raw.subtotal)),
    discount: round2(Math.abs(toNumber(raw.discount) ?? 0)) || null,
    tax_label: text(raw.tax_label, 30),
    tax_rate: toNumber(raw.tax_rate),
    tax_amount: round2(toNumber(raw.tax_amount)),
    service_charge: round2(toNumber(raw.service_charge)),
    tip: round2(toNumber(raw.tip)),
    total: round2(toNumber(raw.total)),
    language: text(raw.language, 30),
    notes: text(raw.notes, 300),
  };
}

// 6767.7 -> "6,767.70": numbers in messages look the way they are printed on a receipt.
export const money = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const diffText = (expected, printed) => {
  const d = round2(printed - expected);
  return `${money(Math.abs(d))} ${d > 0 ? 'more' : 'less'}`;
};

// Allows for rounding (a few paisa or fils), never for a real mistake.
const near = (a, b) => Math.abs(a - b) <= 0.05 + Math.abs(b) * 0.0001;

// Checks the arithmetic a person would check by hand. Returns a status and plain-English findings.
export function checkReceipt(r) {
  const issues = [];
  const passed = [];
  const lines = r.line_items || [];
  const sumLines = round2(lines.reduce((s, it) => s + (it.amount ?? 0), 0));

  if (!r.vendor_name) issues.push({ field: 'vendor_name', text: 'Vendor name is missing.' });
  if (!r.date) issues.push({ field: 'date', text: 'Date is missing or unreadable.' });
  else if (new Date(`${r.date}T00:00:00Z`).getTime() > Date.now() + 2 * 86400000) issues.push({ field: 'date', text: 'Date is in the future.' });
  if (r.total === null || r.total === undefined) issues.push({ field: 'total', text: 'Total is missing.' });

  lines.forEach((it, i) => {
    if (it.quantity !== null && it.unit_price !== null && it.amount !== null && !near(round2(it.quantity * it.unit_price), it.amount)) {
      issues.push({ field: `line_items.${i}`, text: `Line ${i + 1}: ${it.quantity} × ${money(it.unit_price)} = ${money(it.quantity * it.unit_price)}, but the line says ${money(it.amount)}.` });
    }
  });

  const base = r.subtotal ?? (lines.length ? sumLines : null);
  if (lines.length && r.subtotal !== null && r.subtotal !== undefined) {
    if (near(sumLines, r.subtotal)) passed.push('Line items add up to the subtotal.');
    else issues.push({ field: 'subtotal', text: `Line items add up to ${money(sumLines)}, but the printed subtotal is ${money(r.subtotal)} (${diffText(sumLines, r.subtotal)}).` });
  }

  if (base !== null && r.total !== null && r.total !== undefined) {
    const extras = (r.discount ?? 0) || r.tax_amount || r.service_charge || r.tip;
    const expected = round2(base - (r.discount ?? 0) + (r.tax_amount ?? 0) + (r.service_charge ?? 0) + (r.tip ?? 0));
    // what "expected" is made of, in the words printed on the receipt
    const what = r.subtotal !== null && r.subtotal !== undefined
      ? (extras ? 'Subtotal, tax and charges' : 'The subtotal')
      : (extras ? 'Line items, tax and charges' : 'Line items');
    const one = what === 'The subtotal';
    // Many receipts print prices with tax already included: the total then equals the subtotal.
    if (near(expected, r.total) || (r.tax_amount && near(base, r.total))) passed.push(`${what} ${one ? 'matches' : 'add up to'} the total.`);
    else issues.push({ field: 'total', text: `${what} ${one ? 'comes' : 'come'} to ${money(expected)}, but the printed total is ${money(r.total)} (${diffText(expected, r.total)}).` });
  }

  if (r.tax_rate && r.tax_amount && base) {
    const expectedTax = round2((base - (r.discount ?? 0)) * r.tax_rate / 100);
    if (near(expectedTax, r.tax_amount) || Math.abs(expectedTax - r.tax_amount) <= 1) passed.push(`Tax matches ${r.tax_rate}%.`);
    else issues.push({ field: 'tax_amount', text: `${r.tax_rate}% of ${money(base - (r.discount ?? 0))} is ${money(expectedTax)}, but the printed tax is ${money(r.tax_amount)}.` });
  }

  const status = issues.length === 0 ? (passed.length ? 'verified' : 'unchecked') : 'review';
  return { status, issues, passed, sum_of_lines: sumLines };
}

// Same vendor, same date and same total: almost certainly the same receipt uploaded twice.
export function duplicateKey(r) {
  if (!r?.vendor_name || r.total === null || r.total === undefined) return null;
  return `${r.vendor_name.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]/g, '')}|${r.date}|${r.total}`;
}
