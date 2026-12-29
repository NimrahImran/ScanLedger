// Builds the downloadable files. Excel: a Summary sheet (one row per document), a Line items sheet
// and a Checks sheet, styled in the brand colours, with number formats, frozen headers and filters.
import { checkReceipt } from '../../shared/receipt.js';

const HEAD = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF641650' } };
const BAND = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6F8F1' } };
const MONEY = '#,##0.00';

function style(ws) {
  ws.getRow(1).eachCell((c) => {
    c.fill = HEAD;
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, name: 'Calibri', size: 11 };
    c.alignment = { vertical: 'middle' };
  });
  ws.getRow(1).height = 22;
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columnCount } };
  ws.eachRow((row, i) => { if (i > 1 && i % 2 === 1) row.eachCell({ includeEmpty: true }, (c) => { c.fill = BAND; }); });
}

export async function toExcel(docs) {
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  wb.creator = 'ScanLedger';
  wb.created = new Date();

  const sum = wb.addWorksheet('Summary');
  sum.columns = [
    { header: 'File', key: 'file', width: 26 }, { header: 'Vendor', key: 'vendor', width: 28 }, { header: 'Date', key: 'date', width: 12 },
    { header: 'Document no.', key: 'no', width: 16 }, { header: 'Type', key: 'type', width: 10 }, { header: 'Category', key: 'cat', width: 18 },
    { header: 'Currency', key: 'cur', width: 10 }, { header: 'Subtotal', key: 'sub', width: 13, style: { numFmt: MONEY } },
    { header: 'Discount', key: 'disc', width: 12, style: { numFmt: MONEY } }, { header: 'Tax', key: 'tax', width: 12, style: { numFmt: MONEY } },
    { header: 'Service charge', key: 'svc', width: 15, style: { numFmt: MONEY } }, { header: 'Total', key: 'total', width: 14, style: { numFmt: MONEY } },
    { header: 'Payment', key: 'pay', width: 20 }, { header: 'Tax ID', key: 'taxid', width: 22 }, { header: 'Check', key: 'check', width: 14 },
  ];
  const items = wb.addWorksheet('Line items');
  items.columns = [
    { header: 'File', key: 'file', width: 26 }, { header: 'Vendor', key: 'vendor', width: 28 }, { header: 'Date', key: 'date', width: 12 },
    { header: 'Description', key: 'desc', width: 38 }, { header: 'Quantity', key: 'q', width: 11 },
    { header: 'Unit price', key: 'u', width: 13, style: { numFmt: MONEY } }, { header: 'Amount', key: 'a', width: 13, style: { numFmt: MONEY } },
    { header: 'Currency', key: 'cur', width: 10 },
  ];
  const checks = wb.addWorksheet('Checks');
  checks.columns = [{ header: 'File', key: 'file', width: 26 }, { header: 'Vendor', key: 'vendor', width: 28 }, { header: 'Result', key: 'res', width: 14 }, { header: 'Finding', key: 'f', width: 80 }];

  let grand = 0; let sameCurrency = true; const cur0 = docs[0]?.receipt.currency;
  docs.forEach(({ name, receipt: r }) => {
    const c = checkReceipt(r);
    const label = c.status === 'verified' ? 'Verified' : c.status === 'review' ? 'Needs review' : 'Not checked';
    sum.addRow({ file: name, vendor: r.vendor_name, date: r.date ? new Date(`${r.date}T00:00:00Z`) : '', no: r.invoice_number, type: r.document_type, cat: r.category, cur: r.currency, sub: r.subtotal, disc: r.discount, tax: r.tax_amount, svc: r.service_charge, total: r.total, pay: r.payment_method, taxid: r.vendor_tax_id, check: label });
    r.line_items.forEach((it) => items.addRow({ file: name, vendor: r.vendor_name, date: r.date ? new Date(`${r.date}T00:00:00Z`) : '', desc: it.description, q: it.quantity, u: it.unit_price, a: it.amount, cur: r.currency }));
    if (c.issues.length) c.issues.forEach((i) => checks.addRow({ file: name, vendor: r.vendor_name, res: 'Needs review', f: i.text }));
    else c.passed.forEach((p) => checks.addRow({ file: name, vendor: r.vendor_name, res: 'Passed', f: p }));
    grand += r.total || 0; if (r.currency !== cur0) sameCurrency = false;
  });
  sum.getColumn('date').numFmt = 'dd-mmm-yyyy';
  items.getColumn('date').numFmt = 'dd-mmm-yyyy';
  [sum, items, checks].forEach(style);
  if (docs.length > 1 && sameCurrency) {
    const row = sum.addRow({ vendor: `Total (${docs.length} documents)`, cur: cur0, total: grand });
    row.font = { bold: true };
    row.eachCell({ includeEmpty: true }, (c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC8F0E4' } }; });
  }
  sum.getColumn('check').eachCell((c, i) => {
    if (i === 1) return;
    if (c.value === 'Verified') c.font = { bold: true, color: { argb: 'FF157A5E' } };
    if (c.value === 'Needs review') c.font = { bold: true, color: { argb: 'FF9A4A00' } };
  });
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

const csvCell = (v) => { const s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function toCsv(docs) {
  const rows = [['File', 'Vendor', 'Date', 'Document no.', 'Category', 'Currency', 'Description', 'Quantity', 'Unit price', 'Amount', 'Subtotal', 'Tax', 'Total']];
  docs.forEach(({ name, receipt: r }) => {
    const lines = r.line_items.length ? r.line_items : [{}];
    lines.forEach((it) => rows.push([name, r.vendor_name, r.date, r.invoice_number, r.category, r.currency, it.description, it.quantity, it.unit_price, it.amount, r.subtotal, r.tax_amount, r.total]));
  });
  return new Blob(['\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
}

export function toJson(docs) {
  return new Blob([JSON.stringify(docs.map(({ name, receipt }) => ({ file: name, ...receipt, check: checkReceipt(receipt) })), null, 2)], { type: 'application/json' });
}

export function download(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
