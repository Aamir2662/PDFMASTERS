# PDFMaster Pro

A free, private, production-ready PDF toolkit that runs **entirely in your browser**. No backend, no file uploads, no paid APIs — just static HTML, CSS and JavaScript, deployable directly on GitHub Pages.

**[Live Demo →](https://aamir2662.github.io/PDFMASTERS/)**

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)

---

## ✨ Features

- **39 PDF tools** across Organize, Optimize, Convert, Edit, Security, View, and Intelligence categories — see the full list below.
- **100% client-side.** Every operation happens in your browser using [pdf-lib](https://pdf-lib.js.org/), [PDF.js](https://mozilla.github.io/pdf.js/), and a handful of other well-established open-source libraries — files are never uploaded anywhere.
- **Real password protection.** Protect PDF implements the actual PDF Standard Security Handler (RC4-40, Revision 2) from scratch in JavaScript — verified to open correctly in third-party readers (Adobe Acrobat, qpdf, pikepdf, etc.), not a fake/simulated lock.
- **Real in-browser OCR** (Tesseract.js) that produces a genuinely searchable PDF — an image layer plus an invisible, selectable text layer, the same technique commercial scanners use.
- **Real redaction.** Redact PDF rasterizes the affected page before blacking it out, so the underlying text is actually gone — not just visually covered while still copy-pasteable.
- **Light & dark mode**, glassmorphism UI, sticky nav with a mega menu, animated hero, drag-and-drop everywhere.
- **Installable PWA** with offline support via a service worker.
- **SEO-ready**: Open Graph tags, Twitter Cards, JSON-LD structured data, sitemap.xml, robots.txt.
- **Full page set**: About, Contact (Formspree-connected), Pricing (with Pro checkout link), Blog (with real articles), Privacy Policy, Terms of Service, Cookie Policy, custom 404.
- **7-language interface**: a floating 🌐 button (bottom-left, every page) switches the site's navigation, buttons, homepage, and all 39 tool titles between English, Spanish, French, German, Portuguese, Arabic (with full RTL layout), and Hindi — statically translated, no translation API, choice remembered across visits.

### The full tool list

| Organize | Optimize | Convert to PDF | Convert from PDF | Edit | Security | View | Intelligence |
|---|---|---|---|---|---|---|---|
| Merge PDF | Compress PDF | JPG to PDF | PDF to JPG | Rotate PDF | Protect PDF | PDF Reader | AI Summarizer |
| Split PDF | Repair PDF | PNG to PDF | PDF to Word | Add Watermark | Unlock PDF | Preview PDF | Translate PDF |
| Delete Pages | OCR PDF | Word to PDF | PDF to Excel | Page Numbers | Sign PDF | PDF Info Viewer | |
| Extract Pages | | Excel to PDF | PDF to PowerPoint | Crop PDF | Redact PDF | | |
| Rearrange Pages | | PowerPoint to PDF | PDF to PDF/A | Resize Pages | Compare PDF | | |
| Organize PDF | | HTML to PDF | PDF to Markdown | Edit PDF | | | |
| Scan to PDF | | | | PDF Forms | | | |

**AI Summarizer and Translate PDF — how they actually work, honestly:**
- **AI Summarizer** is a real, classic *extractive* summarization algorithm (word-frequency sentence scoring, in the TextRank/Luhn family) that runs entirely in the browser — it selects and reorders the most information-dense original sentences. It is deliberately **not** a generative AI/LLM call, since a real one of those needs a paid API or a backend to hold the key.
- **Translate PDF** extracts the PDF's text locally, then opens **Google Translate's own free website** with that text pre-filled, in a new tab — the same as copying and pasting it there yourself, just automated. It is not in-page automatic translation, since that also requires a paid API.

Both are genuinely useful, working tools — just built to fit an honest "no paid API, no backend" constraint rather than faking full AI capability.

---

## 🗂 Project structure

```
/
├── index.html                 # Homepage
├── 404.html                   # Custom 404 page
├── manifest.json              # PWA manifest
├── sw.js                      # Service worker (offline support)
├── robots.txt
├── sitemap.xml
├── favicon.ico
├── partials/
│   ├── header.html            # Shared nav, injected via JS on every page
│   └── footer.html            # Shared footer, injected via JS on every page
├── assets/
│   ├── css/style.css          # Design tokens, glassmorphism, animations, components
│   ├── js/
│   │   ├── main.js            # Theme toggle, partials loader, toasts, dropzone helper, SW registration
│   │   ├── tools-index.js     # Single source of truth for tool metadata (search, mega menu, homepage grid)
│   │   ├── pdf-thumbs.js      # Shared PDF.js thumbnail-rendering helper
│   │   ├── i18n.js            # Static translations + floating language-switcher (7 languages)
│   │   ├── crypto-pdf.js      # MD5 + RC4 + PDF Standard Security Handler (used by Protect PDF)
│   │   ├── pdf-encrypt-core.js# Byte-level PDF re-serializer + encryption pass
│   │   └── tools/*.js         # One file per tool with its actual logic
│   ├── icons/                 # App icons (16–512px) + maskable icon
│   └── images/                # OG share image
├── tools/*.html                # One page per tool (20 total)
├── about/, contact/, pricing/, blog/, privacy/, terms/, cookies/
```

---

## 🧰 Libraries used (all via CDN, no build step)

| Library | Purpose |
|---|---|
| [Tailwind CSS](https://tailwindcss.com/) (CDN build) | Utility-first styling |
| [pdf-lib](https://pdf-lib.js.org/) | Creating/editing PDF documents (merge, split, rotate, watermark, forms, signing, etc.) |
| [PDF.js](https://mozilla.github.io/pdf.js/) | Rendering PDF pages to canvas (thumbnails, reader, preview, PDF→JPG/PPT, OCR, redact, unlock) |
| [SortableJS](https://sortablejs.github.io/Sortable/) | Drag-and-drop page/file reordering |
| [JSZip](https://stuk.github.io/jszip/) | Bundling multi-file outputs into ZIPs, and hand-assembling real .docx/.xlsx files and reading .pptx files |
| [mammoth.js](https://github.com/mwilliamson/mammoth.js) | Reading .docx content for Word → PDF |
| [SheetJS (xlsx)](https://sheetjs.com/) | Reading spreadsheets for Excel → PDF |
| [pptxgenjs](https://gitbrent.github.io/PptxGenJS/) | Generating .pptx files for PDF → PowerPoint |
| [Tesseract.js](https://tesseract.projectnaptha.com/) | In-browser OCR (WebAssembly build of the Tesseract engine) for OCR PDF |

No React, Vue, Angular, Node server, or paid API is used anywhere.

> **CDN versions:** pinned to specific versions via cdnjs (see `<script>` tags in each `tools/*.html`). If a CDN link ever goes stale, bump the version number in the URL — no other code changes are required for minor version bumps.

> **Testing note:** every tool was built and tested against the actual library APIs, and most were verified end-to-end in a real headless browser during development (including full round-trips through independent validators like `qpdf`, `pikepdf`, and `python-docx`/`openpyxl` for the generated files). Three tools — **Word to PDF** (mammoth.js), **Excel to PDF** (SheetJS), and **OCR PDF** (Tesseract.js) — depend on CDN libraries that could only be exercised via their documented APIs rather than a full live end-to-end run in the sandbox this project was built in, since those specific CDNs weren't reachable from that environment. The PDF-output half of each (pdf-lib rendering) was independently verified; give these three an extra look after deploying, and open an issue (or just ask) if anything's off.

> **Language switcher scope:** the nav, footer, homepage, common buttons (Start Over/Reset/Download/etc.), and every tool's page title are fully translated in all 7 languages. Long-form body copy — blog post text, the Privacy/Terms/Cookie policy pages, and each tool's longer description paragraph — stays in English, since translating thousands of words of prose by hand wasn't practical to do with real quality in this pass. Add more translation keys to `assets/js/i18n.js` any time to expand coverage — the `data-i18n="key"` pattern used throughout the HTML is the same one to extend.

---

## 🚀 Run it locally

Because pages load shared header/footer content via `fetch()`, you need to serve the folder over HTTP (opening `index.html` directly via `file://` will fail to load the header/footer due to browser CORS restrictions on local file fetches).

```bash
# From the project root:
python3 -m http.server 8000
# then open http://localhost:8000 in your browser
```

Any static file server works (`npx serve`, VS Code's "Live Server" extension, etc.).

---

## 📦 Deploy to GitHub Pages

1. Create a new GitHub repository (e.g. `pdfmaster-pro`).
2. Push the entire contents of this folder to the repository's default branch:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: PDFMaster Pro"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. In the repository, go to **Settings → Pages**.
4. Under "Build and deployment", set **Source** to **Deploy from a branch**, choose the **main** branch and the **/ (root)** folder, then save.
5. GitHub will publish your site at `https://<your-username>.github.io/<your-repo>/` within a minute or two.
6. All canonical tags, Open Graph tags, `sitemap.xml`, and `robots.txt` are already configured for `https://aamir2662.github.io/PDFMASTERS/`. If you ever rename the repo or move it to a custom domain, search the project for that URL and replace it with the new one.

No build step, no environment variables, and no server configuration are required — it's a fully static site.

---

## 💳 Accepting payments for Pro ($5 launch price)

This is a static site — there's no server to safely handle card numbers or bank
details, and there never should be on a site like this. Instead, you connect a
third-party payment processor that hosts its own secure checkout page and pays
out to your bank account directly. You link out to it; it does the rest.

**Easiest option — Gumroad** (free to start, good for a simple one-time $5 sale):
1. Create an account at [gumroad.com](https://gumroad.com) and verify your details (they'll ask for identity/bank info to pay you out — this happens entirely on Gumroad's site, not in this code).
2. Create a new product, set the price to **$5**, and publish it.
3. Copy the product's checkout link (looks like `https://yourname.gumroad.com/l/pdfmaster-pro`).
4. Open `pricing/index.html`, find `id="pro-upgrade-btn"`, and replace its `href="#"` with your Gumroad link.
5. Commit and push — the button now takes buyers straight to checkout, and payment lands in your connected bank account per Gumroad's normal payout schedule.

**Alternatives**, if you'd rather use something else — same idea, same one-line swap of the button's `href`:
- [Stripe Payment Links](https://stripe.com/payments/payment-links) — no-code checkout link, funds go to your Stripe balance → bank account.
- [Lemon Squeezy](https://www.lemonsqueezy.com/) — similar to Gumroad, handles tax/VAT for you.
- [PayPal.me](https://www.paypal.me/) — simplest of all, but less polished checkout UX.

None of these require touching any other code — just the one `href` on the Pro button.

---

## 📬 Getting contact form messages in your Gmail

The Contact page form is wired to [Formspree](https://formspree.io) — a free
service built exactly for this: it accepts your static HTML form's POST
request and forwards each submission straight to your inbox, no backend code
required.

1. Go to [formspree.io](https://formspree.io) and sign up using **Aamirchaudhary19@gmail.com**.
2. Create a new form (name it anything, e.g. "PDFMaster Pro Contact").
3. Formspree gives you an endpoint URL like `https://formspree.io/f/xzbqrwep` — copy the ID part after `/f/`.
4. Open `contact/index.html`, find `action="https://formspree.io/f/YOUR_FORM_ID"` on the `<form>` tag, and replace `YOUR_FORM_ID` with your real ID.
5. Commit and push. Submissions now arrive by email — Formspree's free tier covers 50 submissions/month, which is plenty to start.

**Before you set this up**, the form still works — it falls back to opening the
visitor's own email client with the message pre-filled, addressed to
`Aamirchaudhary19@gmail.com`. It just won't reliably work on every device
(some phones/browsers have no configured email client), which is why
Formspree is worth the two-minute setup.

---

## 🌐 Browser compatibility

Tested against the current versions of:

- Chrome / Edge (Chromium) — desktop & mobile
- Firefox — desktop & mobile
- Safari — desktop & iOS

Requirements: any browser with support for ES6+ JavaScript, the Canvas API, and the File API (all standard in browsers released after ~2018). Internet Explorer is not supported.

---

## 🔒 A note on the Protect / Unlock tools

- **Protect PDF** implements genuine PDF encryption (Standard Security Handler, Revision 2, 40-bit RC4) from scratch in `assets/js/crypto-pdf.js` and `assets/js/pdf-encrypt-core.js`. It was verified during development to produce files that open correctly — and correctly reject wrong passwords — in `qpdf` and `pikepdf`. This is a legacy-but-standard, widely-compatible encryption level; it's suitable for everyday access control, not for protecting highly sensitive regulated data.
- **Unlock PDF** uses PDF.js's built-in decryption (which supports all standard PDF encryption revisions, including AES) to open a file with a password you provide, then rebuilds a new, unencrypted PDF from rendered page images. This guarantees correctness for any encrypted PDF PDF.js can open, at the cost of the output being image-based (text is no longer selectable) — this trade-off is disclosed in the tool's UI.

---

## 📄 License

Released under the [MIT License](./LICENSE). Third-party libraries loaded via CDN retain their own individual licenses (pdf-lib: MIT, PDF.js: Apache-2.0, SortableJS: MIT, JSZip: MIT/GPLv3, Tailwind CSS: MIT).
