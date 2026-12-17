# ReflowPDF

> Enlarge / reflow PDFs for phone reading, entirely in the browser

**English** · [简体中文](./README.md)

[![Live Demo](https://img.shields.io/badge/demo-live-2563eb)](https://pdf.newzone.top/en/)
[![Deploy](https://github.com/rockbenben/reflowpdf/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/rockbenben/reflowpdf/actions/workflows/deploy-pages.yml)
[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue)](./LICENSE)
[![365 Open Source Plan #017](https://img.shields.io/badge/365%20Open%20Source%20Plan-%23017-1f6feb)](https://github.com/rockbenben/365opensource)

**[▶ Try it live](https://pdf.newzone.top/en/)** — nothing to install, nothing uploaded

![ReflowPDF screenshot](docs/screenshot-en.png)

Drop in a PDF whose text is too small to read on a phone and get one you can actually read — **the file never leaves your browser**. The engine is [k2pdfopt](https://www.willus.com/k2pdfopt/) compiled to WebAssembly.

> **Status:** working demo (see scope below — not a "preserve-layout" tool)

---

## What it does / doesn't (read first)

ReflowPDF fixes "the PDF text is too small on my phone, I keep pinch-zooming" — by
**enlarging / reflowing**, entirely in your browser, nothing uploaded.

**"Will complex layouts (multi-column / figures / tables / equations) get mangled? Is reading order preserved?"** — the most-asked question, answered up front:

- ✅ **Multi-column / figures / tables / equations** (papers) → "Magnify" and "Smart hybrid" **preserve reading order** and enlarge each column/figure **as an intact block** — figures, tables and equations are kept as-is, **never flattened or torn apart**.
- ✅ **Mixed single/two-column pages** (a full-width title/abstract over a two-column body) → "Smart hybrid" keeps the two-column vector and enlarges the full-width parts into big text.
- ✅ **Text-heavy docs** (reports, books) → "Reflow text" reflows into a single big-text column; read on a phone without zooming.
- ⚠️ **It does NOT semantically reconstruct tables/equations.** This tool _magnifies_, it doesn't re-typeset — it won't re-lay a wide table into a portrait mobile table. That reconstruction needs an AI layout model (Adobe Liquid Mode / MinerU-class, backend + upload) and conflicts with the local, no-upload premise.
- ⚠️ **A single-column, full-width dense document** can't both keep its layout and get bigger text — an information-density limit. "Smart hybrid" lifts this for born-digital PDFs by reflowing only the full-width regions; otherwise use "Preserve layout" for a faithful view (text stays small) or "Reflow text" for the biggest type (breaks layout).
- ⚠️ **Scans** (no text layer): "Smart hybrid" falls back to "Magnify"; "Reflow text" would need OCR, which isn't done yet.

## Five layout modes

| Mode                  | Effect                                                                                                                                    | Reading order / figures                               | Best for                              |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------- |
| **Magnify** (default) | Native vector + color kept; auto-detects columns and enlarges each region onto its own page; single-column pages fall back to fit-width   | preserved; figures enlarged as intact blocks          | multi-column / papers with figures    |
| **Smart hybrid**      | Per-page split: two-column regions kept as magnified vector, full-width regions (title/abstract) turned into big text (born-digital only) | preserved; two-column stays vector                    | pages mixing single & two-column      |
| **Column split**      | Vector grid split with draggable cuts, margin trim, range and odd/even layouts, and output preview                                  | preserved; 100% vector, bookmarks & links kept intact | 3/4-column PDFs & tri-fold brochures  |
| **Preserve layout**   | Each page → one page scaled to phone width, vector + color, but text is small                                                             | preserved                                             | faithful preview                      |
| **Reflow text**       | Biggest, single-column text — but rasterizes, drops color, breaks layout; complex tables may garble                                       | preserved but layout broken                           | plain prose                           |

> 🔒 Privacy: conversion runs in the browser via WebAssembly; your PDF is **never uploaded**.

For a tri-fold brochure with the cover on the right, choose **3 cols** and turn on **Separate odd and even pages**. Under **Odd pages**, choose **Custom** and move C before A. Leave **Even pages** set to left to right. Each side has its own grid and reading order. After choosing a PDF, navigate to the corresponding page to drag its cut lines. Turning the switch off restores the shared layout. Turning it back on restores both orders.

For a mix of three- and four-column pages, start with **3 cols**. Select **Page range**, enter the original page numbers (e.g. `5` or `5, 8-10`), then select **Add**. Choose four columns for those pages, or two to read each pair of columns together. Other pages keep their existing layout.

Your browser remembers the last tool, layout and export options locally. Changing PDFs resets cut positions, page ranges and pages to keep whole. The saved preferences exclude PDF content and filenames.

## PDF to HTML

Choose **PDF to HTML** for an offline, continuously scrolling reader. The defaults are AVIF, 1200 px wide and quality 50. You can also choose WebP or JPEG and adjust the width and quality. Enable **Contents** to show the output page number beside each internal bookmark. Select the title or number to jump to that page.

After splitting or reflowing, select **Export as HTML…** to review the generated PDF’s export options before starting. Choose Smaller (40), Balanced (50), Sharper (65), or set a custom value. Quality scales differ across formats. The result compares the exported size with the PDF used for conversion.

- **Single HTML file** embeds the images for easy sharing and preview.
- **ZIP** contains `index.html` and `images/`. Extract the archive and open `index.html`, or host both together. This avoids Base64 overhead for longer documents.

The browser loads the selected encoder on demand and uses up to two AVIF workers on capable desktops. Images preserve the layout but make the body text unsearchable and unselectable. AVIF takes longer to encode. Text-heavy PDFs may grow in size. See the [AVIF measurements](docs/avif-benchmark.md) for the preset tradeoffs.

Thanks to [mrfragger](https://github.com/rockbenben/reflowpdf/issues/2#issuecomment-7765463444) for suggesting AVIF web export.

## Use it online

Open the [demo](https://pdf.newzone.top/en/) → drop a PDF → pick a mode →
Convert → Download. The first conversion downloads the ~36MB engine (CJK fonts included)
with live byte progress and a cancel control; the engine then stays on your device
(the browser's IndexedDB, revalidated by ETag), so later visits don't download it again.

## Build locally

```bash
bash scripts/fetch-src.sh          # vendor k2pdfopt v2.55 + MuPDF 1.23.7 (gitignored)
npm run build:wasm                 # Docker + Emscripten → dist/k2pdfopt.{mjs,wasm}
npm test && npm run test:engine    # unit + engine integration tests
npm run build:pages && npx vite preview   # local demo preview
npm run audit:design               # fail if theme.ts / design.css / og-card.html disagree on a colour
npm run make:sample                # headless-Chrome print of test/sample-paper.html → the README screenshot's input
```

> Visual tokens live in **`DESIGN.md`** (colour, type, radius, spacing, elevation, component rules).
> `sandbox/theme.ts`, `sandbox/design.css` and `docs/og-card.html` all draw from it, and
> `npm run audit:design` fails when the three copies drift apart.

> ⚠️ Don't use `npm run dev`: the engine glue is served from `publicDir`, and Vite dev
> refuses to `import()` a public asset from source. `build + preview` and GitHub Pages work fine.

## Deploy to GitHub Pages

Push to GitHub, then **Settings → Pages → Source: "GitHub Actions"**. The bundled
`.github/workflows/deploy-pages.yml` builds the wasm (Docker + Emscripten) and the demo
(relative base, subpath-safe) and publishes it. The footer GitHub link is injected from
`GITHUB_REPOSITORY` in CI. If `dist/k2pdfopt.wasm` is committed, CI skips the (slow) wasm rebuild.

`.github/workflows/test.yml` runs `npm run typecheck` + `npm test` on every push and PR.
It never touches the wasm toolchain (the unit tests inject a fake worker), so it stays
independent of the deploy pipeline.

### EdgeOne Pages

Deploy the root of the `gh-pages` branch, or compile the engine locally and deploy
`sandbox-dist/` after `npm run build:pages`. The build splits the WASM into parts
of up to 20 MiB each. The worker reassembles them in order. The original
`dist/k2pdfopt.wasm` stays intact.

For optional Blob or CDN hosting, serve matching `k2pdfopt.mjs` and full
`k2pdfopt.wasm` files in one public directory with CORS enabled and a JavaScript
MIME type for `.mjs`. Set the GitHub Actions repository variable
`VITE_ENGINE_BASE_URL` to the directory URL ending in `/` and rebuild to omit
the local engine from the site.

## How it works

`PDF bytes → k2pdfopt (WASM) in a Web Worker → reflowed/enlarged PDF bytes`, off the main thread.
The engine (`src/engine/`) is decoupled from the UI (`src/ui/`) and reusable.

## API

```ts
import { convertPdf } from "./src/engine/convertPdf";

const out = await convertPdf(
  pdfBytes,
  {
    layout: "magnify", // "magnify" (default) | "hybrid" | "split" | "preserve" | "reflow"
    device: "phone", // "phone" | "tablet" | { width, height, dpi }
    columns: "auto", // 1 | 2 | 4 | "auto" (reflow-only)
    fontScale: 1.0,
    trimMargins: true, // reflow-only
    split: { columns: 3, rows: 1, columnOrder: [2, 0, 1] }, // Zero-based columns from the left, output C → A → B
    onProgress: ({ page, total }) => console.log(`${page}/${total}`),
    onNotice: (code) => {}, // non-fatal notices, e.g. "noTextLayerFallback"
    onEngineProgress: ({ loaded, total, source }) => {}, // engine bytes; total 0 = unknown length
    signal: controller.signal, // cancel: kills the worker, rejects with an AbortError
  },
  {
    // worker creation is bundler-specific — caller must provide it (see sandbox/main.tsx)
    moduleUrl: new URL("k2pdfopt.mjs", document.baseURI).href,
    createWorker: () => new Worker(new URL("./engine/worker.ts", import.meta.url), { type: "module" }),
  },
);
```

## Known limitations / to-do

- **You can't keep the layout *and* enlarge the text** (a full-width single column): that's a physical constraint, not a bug. "Smart hybrid" softens it by reflowing full-width blocks, but only for **digital PDFs that have a text layer**; scans without one fall back to "Magnify" automatically.
- **"Smart hybrid" depends on pdf.js + pdf-lib**: only that mode **lazy-loads** them (dynamic `import()`), so the other three modes' worker stays small. It does not semantically restructure tables or formulas — that needs an AI layout model plus a backend, which conflicts with staying local and upload-free.
- **The engine wasm is around 36 MB** (base-14 + CJK fonts + ICC): the first conversion has to download it, and that wait is unavoidable on a weak connection. Afterwards it lives on the device (IndexedDB, revalidated by ETag), so repeat visits don't download it. Static hosts generally offer only gzip, and this binary doesn't shrink much — the lever is downloading less, not compressing differently.
- **Device pixel/DPI presets** still need calibrating against real-device output (`DEVICES` in `src/engine/flags.ts`).
- **CI recompiles MuPDF on every deploy** (no cross-run cache, a few minutes). Committing a prebuilt artifact instead is an option.
- zlib's `gz*` lseek/off_t signature warnings: harmless, and only affect reading gz-compressed input — the PDF path doesn't go through it.

## License & credits

Released under **AGPL-3.0**, because the distributed `.wasm` bundles
[MuPDF](https://mupdf.com/) (**AGPL-3.0** / commercial) and
[k2pdfopt](https://www.willus.com/k2pdfopt/) (**GPL-3.0**); their strong copyleft governs
the whole distribution (see [`LICENSE`](./LICENSE)). Thanks to willus.com (k2pdfopt) and
Artifex (MuPDF). The interactive "Column split" mode was inspired by
[mrfragger/pdf-bookmark-editor](https://github.com/mrfragger/pdf-bookmark-editor) (`pdfcolumnsplitter.html`, MIT).

## About the 365 Open Source Plan

Project **#017** of the [365 Open Source Plan](https://github.com/rockbenben/365opensource) — one person + AI, 300+ open-source projects in a year. [Submit your idea →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
