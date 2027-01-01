# biodata-pro: issue tracker

Last updated: 2027-01-01. Read this whole file before changing code.

## Status

| # | Issue | Difficulty | Status |
|---|---|---|---|
| 1 | Draft lost on refresh | Easy | **Fixed** |
| 2 | Templates drop entered details | Medium | Pending |
| 3 | Weak SEO and social sharing | Mixed | **Fixed locally** (indexing pending deployment) |
| 4 | Weak PDF quality | Medium | Pending |
| 5 | Large photos slow the form | Easy | **Fixed** |
| 6 | Unversioned third-party script | Easy | **Fixed locally** |
| 7 | Internal files are public | Easy | **Fixed locally** |
| 8 | No WhatsApp share or usage tracking | Easy | **Fixed locally** |
| 9 | Marketing claims that may be untrue | Easy | **Fixed locally** |

Issues 2 and 4 remain pending. Issue 3 needs post-deployment verification.
Payment work is in [PAYMENT_BLUEPRINT.md](PAYMENT_BLUEPRINT.md).

**Fixed means implemented locally. Verify deployment separately.**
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

### 3b. Landing pages
- Added eight static guides for Hindi, Gujarati, Marathi, boy, girl, Word format, PDF and sample profiles. The Word guide provides copyable text for editing in Word.
- Edit `script/guides.mjs` and run `node script/guides.mjs` to refresh the HTML, directory links and sitemap. Publish the generated files with the site. No build step runs on Pages.
- For new URLs, update the local preview allowlist in `script/serve-static.mjs` and the guide inventory in `tests/guides.test.mjs`. The three gallery thumbnails in `assets/guide-*.webp` show the first three designs.
- After deployment, check each canonical URL returns HTTP 200 and inspect the pages in Search Console.

### Mobile menu (added later on 2026-12-27)
- The open menu was only 40px tall because `backdrop-filter` on the header contained it. Fixed in `styles/clarity.css`; the close (✕) icon now shows too. Do not add `backdrop-filter` back to `.navbar`.

### 6-9. Local fixes (2027-01-01)
- The wedding card loads html2canvas 1.4.1 from js/vendor/. The preview server allows that file.
- Pages excludes internal files. List each script/ file explicitly because excluding "script" also removed script.js in a previous deployment. Public repository files remain visible on GitHub.
- On supported devices, download on mobile or prepare a PDF on desktop, then tap Share PDF and choose an app. Editing invalidates the file. Analytics events form_started, template_selected, download_clicked and download_requested include only template index and language as custom parameters. Opening desktop print counts as a request.
- Removed unverified user counts. Payment claims remain in PAYMENT_BLUEPRINT.md.
- Regression checks live in tests/sharing.test.mjs.

### Still to check by a human
- After deployment, check script.js and js/vendor/html2canvas.min.js return 200 and docs/ISSUES.md, README.md, package.json and script/serve-static.mjs return 404.
- Check sharing to WhatsApp on a real device.
- Upload a camera photo on a real Android phone and iPhone (size, rotation).
- Have native speakers check the new Hindi, Gujarati and Marathi text.
- After deploy: submit the sitemap in Google Search Console and test a WhatsApp link preview.

## Pending

Suggested order: 2, then 4.

### 2. Templates drop entered details

Measured by rendering each template with all fields filled:

| Template (index) | Missing fields |
|---|---|
| Minimal Zen (0) | subCaste, familyStatus, aboutFamily, contactPerson |
| Elegant Classic (1) | familyStatus, email |
| Modern Edge (2) | nakshatra, aboutFamily, contactPerson |
| Royal Traditional (3) | familyStatus, aboutFamily |
| Glassmorphic (4) | complexion, nakshatra, hobbies, familyStatus, aboutFamily, contactPerson |
| Dark Luxe (5) | hobbies, aboutFamily, contactPerson |
| Floral Pink (6) | complexion, subCaste, rashi, nakshatra, hobbies, familyStatus, aboutFamily, contactPerson |
| Green Nature (7) | nakshatra, hobbies, familyStatus, aboutFamily, contactPerson |
| Blue Professional (8) | aboutFamily, contactPerson |
| Purple Gradient (9) | dob, complexion, nakshatra, hobbies, familyStatus, aboutFamily, contactPerson |

How to fix (`js/templates.js`):
1. Add each missing field using that template's existing row helper and style. Use English labels that already exist in `js/localization.js`, or they will not translate.
2. Skip empty values. `createTableRow`, `createTableRowFull`, `createRedDetailItem`, `createBlueTableRow` and some inline markup print `-`. Missing name/occupation print `Your Name` / `Occupation`.
3. Add a test: for every template, every filled field appears in the output; with empty data, no `-` or `Your Name` appears.
4. Check long content at A4 size in the preview and PDF.

Optional, as a separate change: add birth time and birth place. This touches `FIELD_NAMES` (`js/state.js`), `index.html`, `js/localization.js` (4 languages), `js/sample.js`, all templates, and tests that expect 29 fields / 30 checkboxes.

Ask the owner before changing how a template looks.

### 4. Weak PDF quality
- **Phones:** `js/export.js` `html2canvasOptions` uses `scale: Math.min(1.45, window.devicePixelRatio || 1.25)`, about 139 DPI. Try `scale: 2.5`. Test on a low-end Android and an iPhone; if it crashes or renders blank, fall back to 2.
- **Desktop:** users get a popup and print dialog. Make direct download the default (reuse the mobile path) and keep "Print" as a second button.
- **Done when:** text is sharp at 100% zoom, one-page biodata stays one page, all 4 languages render, tests pass.
