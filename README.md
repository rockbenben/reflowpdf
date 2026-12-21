# ReflowPDF

> Enlarge, split, or export a PDF for comfortable phone reading — all inside your browser.

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](LICENSE) [![365 Open Source Plan #017](https://img.shields.io/badge/365%20Open%20Source%20Plan-%23017-1f6feb)](https://github.com/rockbenben/365opensource)

[▶ Try it](https://pdf.newzone.top/en/) · [简体中文](README.zh.md)

**English** · [简体中文](README.zh.md) · [繁體中文](docs/i18n/README.zh-Hant.md) · [日本語](docs/i18n/README.ja.md) · [한국어](docs/i18n/README.ko.md) · [Español](docs/i18n/README.es.md) · [Português](docs/i18n/README.pt.md) · [Français](docs/i18n/README.fr.md) · [Deutsch](docs/i18n/README.de.md) · [Italiano](docs/i18n/README.it.md) · [Русский](docs/i18n/README.ru.md) · [العربية](docs/i18n/README.ar.md) · [हिन्दी](docs/i18n/README.hi.md) · [Bahasa Indonesia](docs/i18n/README.id.md) · [ไทย](docs/i18n/README.th.md) · [Türkçe](docs/i18n/README.tr.md) · [Tiếng Việt](docs/i18n/README.vi.md) · [বাংলা](docs/i18n/README.bn.md) · [Magyar](docs/i18n/README.hu.md)

![ReflowPDF workbench with Auto reflow, Column split and PDF to HTML tabs](docs/screenshot-en.png)

ReflowPDF turns a PDF whose text is too small on a phone into one you can actually read. Three tools share one workbench — **Auto reflow**, **Column split** and **PDF to HTML** — and the file never leaves your browser; the engine is [k2pdfopt](https://www.willus.com/k2pdfopt/) compiled to WebAssembly.

- **Column-aware reflow, not just zoom** — Auto reflow detects columns and regions, keeps colour and vectors, and Smart hybrid re-flows full-width headings and abstracts into large text (born-digital PDFs only).
- **Lossless column split** — cuts with pdf-lib instead of rasterizing: text stays selectable, links and bookmarks remap to the right tile, and odd/even grids, page ranges and custom reading order are built in.
- **Offline HTML reader** — PDF to HTML exports AVIF / WebP / JPEG pages with a nested bookmark table of contents, as one file or a ZIP.
- **Local by design** — k2pdfopt and MuPDF run as WebAssembly in a Web Worker; no upload, no account, no backend, and the ~36 MB engine (CJK fonts included) is cached after the first run.
- **Free and open source** — AGPL-3.0, 19 interface languages, no install, in any current desktop or mobile browser.

## Supported

| Aspect | What you get |
| --- | --- |
| Input | Born-digital PDFs with a text layer (papers, reports, brochures, N×M layouts). Scans can still be magnified or split; **Reflow text** needs OCR, which isn't implemented. |
| Output | Phone or tablet PDF, lossless vector split PDF, or an offline HTML page with AVIF / WebP / JPEG images |
| Browser | Any current desktop or mobile browser. Auto reflow downloads the ~36 MB engine once, then keeps it in IndexedDB. |
| Where files go | Nowhere — conversion runs in a Web Worker on your device. No upload, no account, no backend. |
| Interface languages | 19, linked above; the root URL picks your browser language and remembers your last choice. |
| License | AGPL-3.0, because the distributed `.wasm` bundles MuPDF (AGPL-3.0) and k2pdfopt (GPL-3.0). |

## What it does

**Auto reflow — one click, four layouts.**

| Layout | Effect | Best for |
| --- | --- | --- |
| **Magnify** (default) | Keeps colours and vectors; detects columns and regions and puts each on its own page at device width | multi-column papers and reports with figures |
| **Smart hybrid** | Two-column regions stay vector and enlarged; full-width headings and abstracts are re-flowed into big text (born-digital only; scans fall back to Magnify) | pages mixing one- and two-column bands |
| **Preserve layout** | Each source page → one page scaled to phone width, vector and colour intact | comparing against the original page |
| **Reflow text** | Re-wraps body text into one large column; rasterizes, drops colour, may break complex tables | novels, notes and plain prose |

On single-column pages **Magnify** and **Preserve layout** look the same; on pure two-column pages **Smart hybrid** is close to **Magnify**. Target device switches between Phone and Tablet; **Reflow text** exposes font scale, max columns to detect (1 / 2 / 4) and white-margin trimming.

**Column split — lossless vector.** Cuts with pdf-lib instead of rasterizing: text stays selectable, colours and sharpness are untouched, and internal links and bookmarks are remapped to the right tile. Drag red cut lines or auto-detect gutters; presets cover 2 / 3 / 4 columns and 2×2 (up to 12 rows and columns), with overlap in pt and pages kept whole (`1, 8-9`). **Separate odd and even pages** gives each parity its own grid and reading order; **Page range** mixes grids in one PDF (3 columns by default, 4 columns on pages `5, 8-10`). Reading order is left-to-right, right-to-left or custom — drag columns, or individual tiles in multi-row layouts. **Preview cuts** flips pages in final output order before download.

**PDF to HTML — an offline scrolling reader.** Pages become AVIF (default), WebP or JPEG at 800 / 1200 / 1600 px or any custom width, with **Smaller** (40), **Balanced** (50) and **Sharper** (65) presets or a 1–100 value. Export one self-contained HTML file or a ZIP with `index.html` and `images/` (avoiding Base64's ~33% overhead). Use **Page range** (for example, 10–20) to compare image quality and file size before exporting a long PDF. Selected pages are renumbered within the export, and the table of contents links only to included pages. The downloaded HTML or ZIP reader can switch its toolbar among 19 languages offline without altering the PDF pages or bookmark titles. The offline reader offers Original (default), Dark, and Dark grayscale. These options only affect on-screen display; printed pages keep their original colors. Jump straight to a page or choose Fit width or Original size. Where local storage is available, reopening the same file at the same location resumes at the last page. A renamed, moved, or separately copied file starts with its own progress. After a reflow or split, **Export as HTML…** reuses the processed PDF without uploading again, and shows the size change against the input. AVIF runs on up to two workers on capable desktops: a 9-page sample dropped from 4.46 s to 2.88 s with byte-identical output — see [AVIF measurements](docs/avif-benchmark.md).

Choose or drop multiple PDFs to run any of the three tools as a batch. All files use the same settings (for Column split, review the grid on the first file). The browser processes one file at a time. Failed files are reported separately and do not stop the queue; cancelling keeps completed results. Download results individually or together in one ZIP. Browsers with a native Save dialog can stream the ZIP directly to disk; other browsers prepare the archive in memory. No files are uploaded.

## Quick start

1. Open <https://pdf.newzone.top/en/> — the root URL detects your language, or choose one from the top-right menu (19 locales such as `/zh/`, `/ja/`, `/de/`, `/ar/`).
2. Drop a PDF into the page.
3. Pick a tool:
   - **Auto reflow** for papers, reports and prose — start with **Magnify**.
   - **Column split** for multi-column grids and tri-fold brochures.
   - **PDF to HTML** for an offline scrolling page.
4. Preview the result and download. After Auto reflow or Column split, **Export as HTML…** carries that result straight into the HTML exporter.

## Usage

**First run.** Auto reflow downloads the ~36 MB engine (CJK fonts included) with live byte progress and a Cancel button; it then lives in IndexedDB, revalidated by ETag, so later visits don't download it again. Column split and PDF to HTML need no k2pdfopt engine.

**Tri-fold brochure with the cover on the right.** Choose **Column split** → **3 cols**, turn on **Separate odd and even pages**, set **Odd pages** to **Custom** and drag C before A (C → A → B); leave **Even pages** at Left to right (A → B → C). Flip to the page you want and drag its cut lines.

**Mixed grids in one PDF.** Start with 3 columns, open **Page range**, enter original page numbers (e.g. `5, 8-10`), then choose 4 columns for those pages — or 2 to read each pair of columns together. Priority: pages kept whole > page range > odd/even > default layout.

Your browser remembers the last tool, layout, device and export options. Changing PDFs resets cut lines, page ranges and pages kept whole; PDF content and filenames are never stored.

## Limitations

- **Layout and larger text can't both win on a full-width column.** Information density leaves two choices: **Preserve layout** (small text) or **Reflow text** (layout broken). **Smart hybrid** softens this for born-digital PDFs only; scans fall back to **Magnify**, and OCR isn't implemented.
- **No semantic table or equation reconstruction.** ReflowPDF magnifies and cuts; it does not re-typeset a wide table for a portrait screen. That needs an AI layout model (Adobe Liquid Mode / MinerU class) plus a backend, which conflicts with staying local and upload-free.
- **PDF to HTML pages are images.** Body text can't be searched or copied, AVIF encodes slowly, and a small text or vector PDF may grow after rasterizing.
- **Column split can't separate content crossing a cut line** (full-width titles, figures and tables may be sliced), and each page grid needs its own layout; gutter auto-detection on scans can miss.
- **The engine is ~36 MB** on the first Auto reflow (base-14 and CJK fonts included), and the device pixel / DPI presets still need calibrating on real phones (`DEVICES` in `src/engine/flags.ts`).

## Build from source

```bash
bash scripts/fetch-src.sh          # vendor k2pdfopt v2.55 + MuPDF 1.23.7
npm run build:wasm                 # Docker + Emscripten → dist/k2pdfopt.{mjs,wasm}
npm test && npm run test:engine    # unit + engine integration tests
npm run build:pages && npx vite preview
```

> Visual tokens live in `DESIGN.md`; `npm run audit:design` checks the copies stay in sync. Don't preview with `npm run dev` — Vite dev can't `import()` the engine served from `publicDir`. Deployment, architecture and the `convertPdf` API are in [docs/development.md](docs/development.md).

## License & credits

Released under **AGPL-3.0** because the distributed `.wasm` bundles [MuPDF](https://mupdf.com/) (**AGPL-3.0** / commercial) and [k2pdfopt](https://www.willus.com/k2pdfopt/) (**GPL-3.0**); their copyleft governs the whole distribution (full text in [`LICENSE`](LICENSE)). Thanks to willus.com (k2pdfopt) and Artifex (MuPDF). **Column split** was inspired by [mrfragger/pdf-bookmark-editor](https://github.com/mrfragger/pdf-bookmark-editor) (`pdfcolumnsplitter.html`, MIT), and the detailed testing in [issue #2](https://github.com/rockbenben/reflowpdf/issues/2) shaped PDF to HTML and the split fixes.

## About the 365 Open Source Plan

Project **#017** of the [365 Open Source Plan](https://github.com/rockbenben/365opensource) — one person + AI, 300+ open-source projects in a year.

[Submit your idea →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
