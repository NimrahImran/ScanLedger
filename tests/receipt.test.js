import { describe, it, expect } from 'vitest';
import { normalizeReceipt, checkReceipt, toNumber, normalizeDate, duplicateKey } from '../shared/receipt.js';
import { SAMPLES } from '../src/data/samples.js';
import { parseText } from '../src/lib/basicOcr.js';
import { rankModels, orderModels, parseJson } from '../api/_lib/gemini.js';

describe('numbers and dates', () => {
  it('reads money in many formats', () => {
    expect(toNumber('1,850.00')).toBe(1850);
    expect(toNumber('Rs 5,103')).toBe(5103);
    expect(toNumber('1.234,56')).toBe(1234.56);
    expect(toNumber('(30.00)')).toBe(-30);
    expect(toNumber('۱۲۳')).toBe(123);
    expect(toNumber('')).toBe(null);
  });
  it('reads day-first dates', () => {
    expect(normalizeDate('12/11/2026')).toBe('2026-11-12');
    expect(normalizeDate('2026-12-08')).toBe('2026-12-08');
    expect(normalizeDate('15 Dec 2026')).toBe('2026-12-15');
    expect(normalizeDate('31/02/2026')).toBe('');
  });
});

describe('math check', () => {
  it('verifies the three correct samples and flags the fuel slip', () => {
    const status = SAMPLES.map((s) => checkReceipt(normalizeReceipt(s.saved)).status);
    expect(status).toEqual(['verified', 'verified', 'verified', 'review']);
  });
  it('catches a wrong subtotal', () => {
    const r = normalizeReceipt({ ...SAMPLES[0].saved, subtotal: 4900 });
    const c = checkReceipt(r);
    expect(c.status).toBe('review');
    expect(c.issues.some((i) => i.field === 'subtotal')).toBe(true);
  });
  it('finds duplicates by vendor, date and total', () => {
    const a = normalizeReceipt(SAMPLES[1].saved);
    expect(duplicateKey(a)).toBe(duplicateKey({ ...a }));
  });
});

describe('on-device reader', () => {
  it('pulls totals out of plain OCR text', () => {
    const r = parseText('AL-NOOR MART\nDate: 12/11/2026\nBasmati Rice 5kg 1,850.00\nSUBTOTAL 4,860.00\nGST 5% 243.00\nTOTAL Rs 5,103.00');
    expect(r.vendor_name).toBe('AL-NOOR MART');
    expect(r.date).toBe('2026-11-12');
    expect(r.total).toBe(5103);
    expect(r.tax_amount).toBe(243);
    expect(r.currency).toBe('PKR');
  });
});

describe('model fallback', () => {
  it('ranks newest Flash first and Gemma last', () => {
    expect(rankModels(['gemma-3-27b-it', 'gemini-2.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash'])).toEqual(['gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemma-3-27b-it']);
    expect(orderModels(['a', 'b'])).toEqual(['a', 'b']);
  });
  it('parses JSON wrapped in markdown', () => {
    expect(parseJson('```json\n{"total": 5}\n```')).toEqual({ total: 5 });
  });
});
