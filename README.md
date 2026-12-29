# ScanLedger · Receipts in. Excel out.

**AI invoice and receipt extractor.** Snap a photo or drop a PDF: ScanLedger reads the vendor, date, every line item, tax and total with a vision language model, **checks that the numbers add up**, and exports a clean, styled Excel sheet.

**Live:** https://scanledger-gamma.vercel.app

![ScanLedger hero: a glossy 3D folder opens and invoices fly out](docs/hero.jpg)

---

## Why it exists

Shops, accountants and freelancers still type receipts into Excel by hand. Plain OCR does not help much: it returns loose words and cannot tell the total from a phone number. ScanLedger uses a vision model that understands the whole page, forces its answer into a fixed data schema, and then **checks the receipt against itself**, so a misread digit is caught before it reaches the books.

## Features

| | |
|---|---|
| **Line-item extraction** | Every item with quantity, unit price and amount, not only the total |
| **Automatic math check** | Items = subtotal, subtotal − discount + tax + service + tip = total, tax = rate × base |
| **Batch upload** | Up to 20 documents at once, read one after another |
| **Review side by side** | The document next to editable fields; the check re-runs as you type |
| **Duplicate warning** | Same vendor, date and total twice is flagged |
| **Smart categories** | Groceries, Dining, Fuel & Transport, Utilities and more |
| **Styled Excel export** | Summary, Line items and Checks sheets with money formats, frozen headers and filters; CSV and JSON too |
| **Made for the region** | English, Urdu and Arabic text, Urdu digits, day-first dates, PKR / AED / SAR / USD |
| **Never stuck** | Automatic fallback across AI models, plus an on-device OCR reader as the last backup |
| **Private** | Files are processed in memory and never stored; no sign-up |

![The extractor: a fuel slip whose printed total is wrong is flagged for review](docs/extractor.jpg)

## How it works

![The pipeline: upload, clean, read text, find fields, math check, Excel](docs/pipeline.jpg)

1. **Prepare** – in the browser, photos are resized to 2,000 px and re-encoded as JPEG (a 6 MB photo becomes a few hundred KB). PDFs are sent as they are (up to 3 MB).
2. **Read** – `POST /api/extract` sends the file to a Gemini vision model with a strict JSON response schema.
3. **Normalise** – numbers, dates (`YYYY-MM-DD`), currencies (ISO codes) and categories are cleaned into one fixed shape (`shared/receipt.js`).
4. **Verify** – the same shared code checks the arithmetic on the server and live in the browser.
5. **Export** – Excel is built in the browser with ExcelJS; nothing is uploaded again.

### Model fallback

The server lists the models the API key can use and tries them in order: newest Gemini Flash → Gemini Flash-Lite → Gemma 3. A model that answers `429` (quota), `404` or `5xx` is skipped for ten minutes and the next one is tried at once; the last model that worked goes first. An optional second key (`GEMINI_API_KEY_2`) is used when the first is out of quota. If every model is busy, the browser reads the image itself with Tesseract OCR ("basic mode") and the result is clearly labelled.

## Tech stack

- **Frontend:** React 18, Vite, React Router, Three.js (WebGL 3D folder hero and the "noise in, data out" scene), hand-written CSS design system (mint + plum)
- **Backend:** Vercel serverless functions (Node.js), Gemini API (vision + JSON schema), Vercel Blob (private contact inbox)
- **Data:** shared normalisation and math-check module used by both server and browser
- **Export:** ExcelJS, CSV, JSON

## API

### `POST /api/extract`

```json
{ "mime": "image/jpeg", "file": "<base64, no data: prefix>" }
```

Response `200`:

```json
{
  "receipt": {
    "document_type": "receipt",
    "vendor_name": "SAFFRON TABLE",
    "date": "2026-12-08",
    "currency": "AED",
    "category": "Dining",
    "line_items": [{ "description": "Chicken Biryani", "quantity": 2, "unit_price": 42, "amount": 84 }],
    "subtotal": 230, "service_charge": 23,
    "tax_label": "VAT", "tax_rate": 5, "tax_amount": 11.5,
    "total": 264.5
  },
  "check": { "status": "verified", "issues": [], "passed": ["Line items add up to the subtotal.", "…"] },
  "model": "gemini-2.5-flash",
  "attempts": [{ "model": "gemini-2.5-flash", "ok": true, "ms": 2840 }],
  "ms": 2851
}
```

Errors: `415` wrong file type, `413` too large, `422` not a receipt (`NOT_DOCUMENT`), `429` all models busy (`BUSY`), `503` AI not configured (`NO_KEY`).

### Other routes

- `GET /api/health` – which features are switched on (`?models=1` lists the fallback order). Never returns secrets.
- `POST /api/contact` – saves a contact-form message to the private inbox.
- `POST /api/inbox` – password-protected list/delete of messages (used by `/inbox`).

## Run locally

```bash
npm install
npx vite build
MOCK_GEMINI=1 LOCAL_INBOX=1 INBOX_PASSWORD=change-me node scripts/serve-local.mjs
# open http://localhost:4173
```

`MOCK_GEMINI=1` answers with the sample data, so the whole interface can be tried without an API key.

### Environment variables (Vercel)

| Name | Purpose |
|---|---|
| `GEMINI_API_KEY` | Google AI Studio key for the vision models |
| `GEMINI_API_KEY_2` | optional second key, used when the first is out of quota |
| `GEMINI_MODEL` | optional: force a model to be tried first |
| `INBOX_PASSWORD` | password for the private `/inbox` page |
| `BLOB_READ_WRITE_TOKEN` | added automatically when the private Blob store is connected |

## Project structure

```
api/                 serverless functions (extract, health, contact, inbox)
api/_lib/gemini.js   Gemini client with model fallback and cooldowns
shared/receipt.js    normalisation + math check (server and browser)
src/components/      FolderScene (3D hero), PipelineFlow, NoiseField, icons
src/pages/           Home, Extractor, How it works, Features, About, Inbox
src/lib/             image prep, API calls, Excel/CSV/JSON export, on-device OCR
scripts/             local server, offline mock, sample-document generator
public/samples/      four sample documents (fictional businesses)
```

The sample receipts are generated by `scripts/make-samples.py` and use fictional businesses. The fuel slip has a deliberate mistake in its printed total, to show the math check.

---

Built by **Nimra Imran** · AI Engineer
