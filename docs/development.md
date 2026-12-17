# ReflowPDF development notes

Build, deploy, architecture and API reference for [ReflowPDF](../README.md).

## Build locally

```bash
# 1. Vendor the C sources (k2pdfopt v2.55 + MuPDF 1.23.7 → vendor/, gitignored)
bash scripts/fetch-src.sh

# 2. Build the engine in Docker + Emscripten → dist/k2pdfopt.{mjs,wasm}
#    The first run compiles MuPDF (a few minutes, cached in the docker volume k2pdfopt-build)
npm run build:wasm          # Docker must be running

# 3. Tests
npm test                    # unit tests (flags / convertPdf / split / HTML …)
npm run test:engine         # engine integration tests (loads the real wasm on fixtures)

# 4. Preview the demo locally
npm run build:pages && npx vite preview

# 5. Design contract and assets
npm run audit:design        # fails if theme.ts / design.css / og-card.html drift on any colour
npm run make:sample         # headless-Chrome print of test/sample-paper.html → README screenshot input
```

> Visual tokens live in [`DESIGN.md`](../DESIGN.md) (colour, type, radius, spacing, elevation, component rules).
> `sandbox/theme.ts`, `sandbox/design.css` and `docs/og-card.html` all draw from it, and
> `npm run audit:design` fails when the copies drift apart.
> Re-shooting `docs/screenshot*.png` needs a real browser: start preview, load a sample, convert once, capture the workbench.
> `docs/og-image.png` / `docs/og-image-en.png` are rendered from `docs/og-card*.html`.

> ⚠️ **Don't use `npm run dev` to preview.** The engine glue `dist/k2pdfopt.mjs` is served from `publicDir`, and Vite dev
> refuses to `import()` a public asset from source (_"should not be imported from source code"_). `build + preview` and
> GitHub Pages work fine — there it is fetched as a plain file.

## Deploy to GitHub Pages

The bundled `.github/workflows/deploy-pages.yml` builds the WASM engine (Docker + Emscripten, restored from cache or skipped when `dist/` is committed), builds the multilingual static site with a relative base (subpath-safe), verifies the artifacts, and publishes to the `gh-pages` branch. Push to GitHub, then pick **Settings → Pages → Source: "GitHub Actions"** (or point EdgeOne Pages at the `gh-pages` branch root). The footer GitHub link is injected from `GITHUB_REPOSITORY` in CI.

- During build the engine is emitted as a content-hashed `.js` loader (EdgeOne serves `.mjs` as `application/octet-stream`, which module workers reject) and the WASM is split into chunks of at most 20 MiB (EdgeOne's 25 MiB per-file limit). The worker downloads the chunks in order and reassembles them; the original `dist/k2pdfopt.wasm` stays intact.
- For optional Blob/CDN hosting, serve matching `k2pdfopt.mjs` and the full `k2pdfopt.wasm` from one public directory with CORS enabled and a JavaScript MIME type for `.mjs`. Set the repository variable `VITE_ENGINE_BASE_URL` to that directory URL (ending in `/`) and rebuild to omit the local engine copy from the site.
- `.github/workflows/test.yml` runs `npm run typecheck` + `npm test` on every push and PR. It never touches the WASM toolchain (unit tests inject a fake worker), so it stays independent of the deploy pipeline.

## How it works

`PDF bytes → k2pdfopt (WASM) in a Web Worker → reflowed / enlarged PDF bytes`, off the main thread. The engine (`src/engine/`) is decoupled from the UI (`src/ui/`) and reusable.

```text
src/engine/   engine: flags (options → CLI args) · convertPdf (main-thread API) · worker/protocol · engineBytes (download + IndexedDB cache) · runNode (Node tests)
              smart hybrid: segment (pure split logic) · segmentPdf (pdf.js coordinates) · hybrid (orchestration) · pdfCompose (pdf-lib merge)
              column split: columnSplit (pdf-lib N×M vector crop, gutter detection, /Rotate + bookmarks/links remapping)
              PDF to HTML: pdfToHtml (pdf.js render + AVIF/WebP/JPEG workers + ZIP/single-file writer)
src/ui/       antd 6 components (theme tokens customised) + ColumnSplitEditor (drag-cut editor) + HtmlSettings + 19 locale message files
sandbox/      browser demo (Vite; GitHub Pages / EdgeOne Pages)
scripts/      fetch-src.sh · build.sh (host) · in-docker.sh (emcc inside container) · generate-locale-pages.mjs · check-design-tokens.mjs
wasm/         config.h (third-party switches) · shim.c (font stub functions)
test/         fixtures + engine integration/comparison scripts + README sample (sample-paper.html)
docs/         screenshots · OG cards (og-card.html → og-image.png) · avif-benchmark.md · i18n READMEs
DESIGN.md     visual token contract: colour / type / radius / spacing / elevation / component rules
```

## API

```ts
import { convertPdf } from "./src/engine/convertPdf";

const out = await convertPdf(
  pdfBytes, // Uint8Array
  {
    layout: "magnify", // "magnify" (default) | "hybrid" | "split" | "preserve" | "reflow"
    device: "phone", // "phone" | "tablet" | { width, height, dpi }
    onNotice: (code) => {}, // non-fatal notices, e.g. "noTextLayerFallback"
    // engine byte progress; total 0 = unknown length, source tells new download vs local cache
    onEngineProgress: ({ loaded, total, source }) => {},
    signal: controller.signal, // cancel: kills the worker, rejects with an AbortError
    // reflow only:
    columns: "auto", // 1 | 2 | 4 | "auto"
    fontScale: 1.0, // font-scale multiplier
    trimMargins: true,
    // split only:
    split: { columns: 3, rows: 1, columnOrder: [2, 0, 1] }, // zero-based columns from the left, output C → A → B
    onProgress: ({ page, total }) => console.log(`${page}/${total}`),
  },
  {
    // worker creation is bundler-specific — the caller provides it (see sandbox/main.tsx)
    moduleUrl: new URL("k2pdfopt.mjs", document.baseURI).href,
    createWorker: () => new Worker(new URL("./engine/worker.ts", import.meta.url), { type: "module" }),
  },
);
```

## Known limitations / to-do

- **You can't keep the layout _and_ enlarge the text** (a full-width single column): that's a physical constraint, not a bug. Smart hybrid softens it by reflowing full-width blocks, but only for **digital PDFs with a text layer**; scans without one fall back to Magnify automatically.
- **Smart hybrid depends on pdf.js + pdf-lib**, and only that mode lazy-loads them (dynamic `import()`); it does not semantically restructure tables or formulas — that needs an AI layout model plus a backend.
- **The engine WASM is ~36 MB** (base-14 + CJK fonts + ICC): the first Auto reflow conversion has to download it, and that wait is unavoidable on a weak connection. Afterwards it lives in IndexedDB and is revalidated by ETag, so repeat visits don't download it. Static hosts usually only offer gzip, and this binary doesn't shrink much — the lever is downloading less, not compressing differently.
- **PDF to HTML output is raster images**: no text search or copy, AVIF is slow to encode, and pure-text/vector PDFs can grow substantially. Column split, by contrast, is 100% vector and is the right tool when text must stay selectable.
- **Column split cannot separate content that crosses a cut line** (full-width titles, figures, tables may be sliced) and needs one layout per page grid; scans can be split manually but gutter auto-detection may be inaccurate. Pages with a non-default `/UserUnit` are handled, but verify unusual PDFs before printing.
- **Device pixel/DPI presets** still need calibrating against real-device output (`DEVICES` in `src/engine/flags.ts`).
- **CI recompiles MuPDF on every deploy when no cached/committed `dist/` exists** (a few minutes). Committing a prebuilt artifact or relying on the Actions cache avoids it.
- zlib's `gz*` lseek/off_t signature warnings: harmless, and only affect reading gz-compressed input — the PDF path doesn't touch it.
