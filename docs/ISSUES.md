# biodata-pro: issue tracker

Last updated: 2026-12-27. Read this whole file before changing code.

## Status

| # | Issue | Difficulty | Status |
|---|---|---|---|
| 1 | Draft lost on refresh | Easy | **Fixed** |
| 2 | Templates drop entered details | Medium | **Fixed** |
| 3 | Weak SEO and social sharing | Mixed | **Partly fixed** (landing pages pending) |
| 4 | Weak PDF quality | Medium | **Fixed** |
| 5 | Large photos slow the form | Easy | **Fixed** |
| 6 | Unversioned third-party script | Easy | **Fixed** |
| 7 | Internal files are public | Easy | **Fixed** |
| 8 | No WhatsApp share or usage tracking | Easy | **Fixed** |
| 9 | Marketing claims that may be untrue | Easy | **Fixed** |

Top 5 (issues 1–5): 4 fixed, 1 partly fixed. Issues 6–9: all fixed.
Payment work is in [PAYMENT_BLUEPRINT.md](PAYMENT_BLUEPRINT.md).

**Fixed means fixed in the working tree. It was not committed or deployed when this was written.**
Check `git status` and `git log` first.

## Project rules for any agent

- The live site is the **static root**: `index.html`, `script.js`, `js/`, `style.css`, `styles/`. It is served by GitHub Pages with no build step.
- `client/`, `server/`, `shared/` are an unused React scaffold. Do not edit them. Do not use `npm run build`.
- Tests: `node --test tests/*.test.mjs` (Node 24 and Chrome/Edge; some tests need network). All 15 passed on 2026-12-27.
- Local preview: `node script/serve-static.mjs` → http://127.0.0.1:4173. It serves only an allowlist; add new public files there and restart it.
- Every user-facing string needs `en`, `hi`, `gu`, `mr` (`js/ui-copy.js` or `js/localization.js`).
- Never insert user input as HTML. Keep using `js/rendering.js`.
- Never log or send biodata content anywhere (console, analytics, payment notes).
- Do not commit, push or deploy unless the owner asks.

## Fixed

### 1. Draft lost on refresh
- `js/draft.js` saves details, photo, hidden fields and template to `localStorage` (`biodataDraft`).
- Added a "Clear my data" button (`#clearData`) and updated the privacy page.
- Test: `tests/draft.test.mjs`.

### 5. Large photos
- `js/photo.js` resizes uploads to at most 800px JPEG.
- `script.js` `renderPreview()` renders the dialog preview only while it is open.

### 3a. Quick SEO
- Added `assets/preview.png` (share image), `favicon.svg`, `favicon.png`.
- Absolute `og:image` / `twitter:image`; description and social tags on `wedding-card.html`.
- `sitemap.xml` now lists three real pages.

### Mobile menu (added later on 2026-12-27)
- The open menu was only 40px tall because `backdrop-filter` on the header contained it. Fixed in `styles/clarity.css`; the close (✕) icon now shows too. Do not add `backdrop-filter` back to `.navbar`.

### Still to check by a human
- Upload a camera photo on a real Android phone and iPhone (size, rotation).
- Have native speakers check the new Hindi, Gujarati and Marathi text.
- After deploy: submit the sitemap in Google Search Console and test a WhatsApp link preview.

## Pending

Suggested order: 2 → 4 → 6 → 9 → 7 → 8 → 3b.

### 2. Templates drop entered details — Fixed

Fixed in `js/templates.js` by adding each missing field to its template using that template's existing row helper:

| Template (index) | Fields added |
|---|---|
| Minimal Zen (0) | subCaste, familyStatus, aboutFamily, contactPerson |
| Elegant Classic (1) | familyStatus, email |
| Modern Edge (2) | nakshatra, aboutFamily, contactPerson |
| Royal Traditional (3) | familyStatus, aboutFamily |
| Glassmorphic (4) | complexion, nakshatra, hobbies, familyStatus, aboutFamily, contactPerson |
| Dark Luxe (5) | hobbies, aboutFamily, contactPerson |
| Floral Pink (6) | complexion, subCaste, rashi, nakshatra, hobbies, familyStatus, aboutFamily, contactPerson |
| Green Nature (7) | contactPerson |
| Blue Professional (8) | aboutFamily, contactPerson |
| Purple Gradient (9) | dob, complexion, nakshatra, hobbies, familyStatus, aboutFamily, contactPerson |

Empty values still render `-` and missing name/occupation still render `Your Name` / `Occupation`, per existing behavior. Tests cover that every filled field appears in every template output and no placeholder leaks: `tests/templates.test.mjs`.

Optional, as a separate change: add birth time and birth place. This touches `FIELD_NAMES` (`js/state.js`), `index.html`, `js/localization.js` (4 languages), `js/sample.js`, all templates, and tests that expect 29 fields / 30 checkboxes.

Ask the owner before changing how a template looks.

### 4. Weak PDF quality — Fixed
- **Mobile blank PDF fix:** `createPdfDocument` in `js/export.js` now uses document-flow `position: absolute` (removed `position: fixed` and `transform: translateZ(0)`), captures `paperNode` directly, temporarily scrolls to `(0, 0)` (restoring scroll in `finally`), sets `allowTaint: false`, and resets cloned positioning in `onclone`.
- **Higher quality & fallback:** `js/export.js` now targets `scale: 2.5` with a canvas area/dimension cap (`MAX_CANVAS_AREA = 12_000_000`, `MAX_CANVAS_DIM = 4096`) and falls back through `[2.5, 2, 1.5, 1]` on mobile (`[2.5, 2, 1.5]` on desktop) while verifying `canvasHasVisibleContent(canvas)` via `worker.toCanvas().get('canvas')`.
- **Desktop default:** Direct PDF download is now the default on both mobile and desktop (`[data-export]`), with "Print / Save as PDF" kept as a secondary button (`[data-print]`).
- **Still to check by a human:** Test PDF download on a real Android phone and iPhone while scrolled down.

### 6. Unversioned third-party script — Fixed
- Downloaded `html2canvas` `1.4.1` into `js/vendor/html2canvas.min.js`.
- Updated `wedding-card.html` to load `./js/vendor/html2canvas.min.js`.
- Added `js/vendor/html2canvas.min.js` to the `script/serve-static.mjs` allowlist.

### 7. Internal files are public — Fixed
- Added `_config.yml` excluding `docs`, `server`, `client`, `shared`, `script`, `tests`, `worker`, `node_modules`, `plan.md`, `README.md`, `MOBILE_FIXES_IMPLEMENTED.md`, `package*.json`, and build config files.
- **Still to check by a human:** Verify with `curl -I` after deploy. This does not hide files in a public GitHub repository.

### 8. WhatsApp share and tracking — Fixed
- Added "Share PDF" button (`[data-share-pdf]`) using `navigator.share({ files: [lastPdfFile] })` after `navigator.canShare` check. Shown after a PDF is generated. Added `sharePdf` / `shareFailed` in `en`, `hi`, `gu`, `mr` in `js/ui-copy.js`.
- Added `gtag` events: `form_started`, `template_selected`, `download_clicked`, `download_requested`. Sends template index and language only, never field values.

### 9. Marketing claims — Fixed
- Removed "thousands of people trust us", "Join thousands of happy users", and "Trusted by thousands of users" from `index.html`.
- The "100% free" claims remain tracked in the payment blueprint.

### 3b. Landing pages
- Build 5–8 static pages: Hindi, Marathi, Gujarati biodata, biodata for boy, for girl, Word format.
- Each needs its own title, description, canonical, real sample content, a link to `/?lang=xx#create`, and a sitemap entry. No near-duplicate pages.
- Also add each page to the `script/serve-static.mjs` allowlist.
