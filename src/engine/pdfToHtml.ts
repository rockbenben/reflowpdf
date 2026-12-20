import { Zip, ZipPassThrough, strToU8 } from "fflate";
import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";

declare const __PDFJS_ASSETS__: string;

export interface HtmlOptions {
  format: "avif" | "webp" | "jpeg";
  width: number;
  quality: number;
  zip: boolean;
  bookmarks: boolean;
}

function escapeHtml(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

// Only copy internal page targets. Never embed PDF actions, URLs or markup.
export async function outlineHtml(pdf: PDFDocumentProxy) {
  type Outline = Awaited<ReturnType<PDFDocumentProxy["getOutline"]>>;
  async function list(items: Outline): Promise<string> {
    let html = "";
    for (const item of items ?? []) {
      let page = -1;
      try {
        const dest = typeof item.dest === "string" ? await pdf.getDestination(item.dest) : item.dest;
        if (dest?.length) page = Number.isInteger(dest[0]) ? dest[0] : await pdf.getPageIndex(dest[0]);
      } catch {
        // A broken target can still have useful children.
      }
      const title = escapeHtml(item.title);
      const children = await list(item.items);
      if (page >= 0 && page < pdf.numPages) {
        const number = page + 1;
        html += `<li><a href="#p${number}"><bdi>${title}</bdi> <span>${number}</span></a>${children}</li>`;
      } else if (children) html += `<li>${title}${children}</li>`;
    }
    return html ? `<ul>${html}</ul>` : "";
  }
  return list(await pdf.getOutline());
}

function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export interface ReaderDisplayLabels {
  label: string;
  original: string;
  dark: string;
  grayscale: string;
}

const defaultDisplayLabels: ReaderDisplayLabels = {
  label: "Display", original: "Original", dark: "Dark", grayscale: "Dark grayscale",
};

// The offline reader needs no script for switching modes. Only this fixed, CSP-pinned
// script may run, to remember the choice where local-file storage is available.
const DISPLAY_SCRIPT = "(()=>{const group=document.getElementById('display-mode'),modes=Array.from(group.querySelectorAll('input')),key='reflowpdf-reader-display';try{const mode=modes.find(input=>input.value===localStorage.getItem(key));if(mode)mode.checked=true}catch{}group.addEventListener('change',event=>{const mode=event.target;if(!modes.includes(mode)||!mode.checked)return;try{localStorage.setItem(key,mode.value)}catch{}})})();";
const DISPLAY_SCRIPT_HASH = "sha256-s2Bz0eyUmJQyhKYlgH8O3QO8X/Iztn6mL3BQEFCt59E=";

export function htmlWriter(
  opts: HtmlOptions, title: string, toc: string, tocLabel: string, display = defaultDisplayLabels,
) {
  const parts: BlobPart[] = [];
  const zip = opts.zip ? new Zip((error, chunk) => {
    if (error) throw error;
    parts.push(chunk as BlobPart);
  }) : null;
  function addFile(name: string, bytes: Uint8Array) {
    const file = new ZipPassThrough(name);
    zip!.add(file);
    file.push(bytes, true);
  }
  const html: BlobPart[] = zip ? [] : parts;
  html.push(`<!doctype html><html dir="auto"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data: file:; style-src 'unsafe-inline'; script-src '${DISPLAY_SCRIPT_HASH}'">
<title>${escapeHtml(title)}</title><style>
html{background:var(--reader-bg,#e8ebee)}
body{margin:0 auto;max-width:${opts.width}px;background:var(--reader-bg,#e8ebee);color:var(--reader-text,#192838);font:16px/1.6 system-ui,sans-serif}
img{display:block;width:100%;height:auto;margin:0 auto 10px;background:white}
nav{padding:1rem;background:var(--reader-surface,white);margin-bottom:10px;overflow-wrap:anywhere}
ul{padding-inline-start:1.3rem}a{color:var(--reader-link,#155a90)}li{margin:.35rem 0}
nav a{display:flex;justify-content:space-between;align-items:baseline;gap:1em}
nav span{font-variant-numeric:tabular-nums}
.top{position:fixed;bottom:1rem;inset-inline-end:1rem;background:#19334b;color:white;border-radius:50%;text-align:center;width:44px;line-height:44px;text-decoration:none}
.display{position:sticky;top:.5rem;z-index:1;box-sizing:border-box;width:max-content;max-width:calc(100% - 1rem);min-width:0;margin-block:.5rem .75rem;margin-inline:auto .5rem;padding:3px;border:1px solid var(--reader-border,#919fab);border-radius:.8rem;background:var(--reader-surface,white);box-shadow:0 2px 8px #0002}
.display legend,.display input{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.display-options{display:flex;gap:2px;font-size:.875rem;line-height:1.25}
.display label{position:relative;min-width:0;display:flex}
.display label span{box-sizing:border-box;display:grid;place-items:center;min-height:44px;min-width:min(44px,100%);padding:.4rem .65rem;text-align:center;overflow-wrap:anywhere;border:1px solid transparent;border-radius:.55rem;cursor:pointer}
.display label:hover span{background:var(--reader-bg,#e8ebee)}
.display input:checked+span{color:#19334b;background:#d9eaff;border-color:#7197bc;font-weight:650}
.display input:focus-visible+span{outline:2px solid var(--reader-link,#155a90);outline-offset:-2px}
@media(forced-colors:active){.display input:checked+span{border-color:Highlight!important;color:HighlightText!important;background:Highlight!important;forced-color-adjust:none}}
@media screen{
  img,nav{scroll-margin-top:5rem}
  html:has(#display-mode input:is([value=dark],[value=gray]):checked){color-scheme:dark;--reader-bg:#191b1d;--reader-surface:#24272a;--reader-text:#eceff1;--reader-link:#9ad0ff;--reader-border:#929a9f}
  html:has(#display-mode input:is([value=dark],[value=gray]):checked) .display input:checked+span{color:#e2f0ff;background:#263f56;border-color:#7dadd9}
  html:has(#display-mode input[value=dark]:checked) body>img{filter:invert(.9) hue-rotate(180deg)}
  html:has(#display-mode input[value=gray]:checked) body>img{filter:grayscale(1) invert(.9)}
}
@media print{html,body{background:white}nav,.top,.display{display:none}img{margin:0;break-after:page}}
</style></head><body>
<fieldset class="display" id="display-mode" dir="auto"><legend>${escapeHtml(display.label)}</legend><div class="display-options">
<label><input type="radio" name="display-mode" value="original" checked><span>${escapeHtml(display.original)}</span></label>
<label><input type="radio" name="display-mode" value="dark"><span>${escapeHtml(display.dark)}</span></label>
<label><input type="radio" name="display-mode" value="gray"><span>${escapeHtml(display.grayscale)}</span></label>
</div></fieldset><script>${DISPLAY_SCRIPT}</script>`);
  if (toc) html.push(`<nav id="toc"><strong>${escapeHtml(tocLabel)}</strong>${toc}</nav>
<a class="top" href="#toc" aria-label="${escapeHtml(tocLabel)}">↑</a>`);
  return {
    async page(n: number, height: number, bytes: ArrayBuffer) {
      let src = `images/${n}.${opts.format}`;
      if (zip) addFile(src, new Uint8Array(bytes));
      else src = await dataUrl(new Blob([bytes], { type: "image/" + opts.format }));
      const tag = `<img id="p${n}" width="${opts.width}" height="${height}" alt="${n}" loading="lazy" src="${src}">\n`;
      // Release each page's Base64 string before rendering the next page.
      html.push(zip ? tag : new Blob([tag]));
    },
    finish() {
      html.push("</body></html>");
      if (zip) {
        addFile("index.html", strToU8(html.join("")));
        zip.end();
      }
      return new Blob(parts, { type: zip ? "application/zip" : "text/html;charset=utf-8" });
    },
  };
}

export async function pdfToHtml(
  input: Uint8Array, opts: HtmlOptions, title: string, tocLabel: string,
  signal: AbortSignal, progress: (page: number, total: number) => void,
  display?: ReaderDisplayLabels,
) {
  const [pdfjs, pdfjsWorker] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.mjs"),
  ]);
  signal.throwIfAborted();
  (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = pdfjsWorker;
  const assets = new URL(__PDFJS_ASSETS__, import.meta.url).href;
  const task = pdfjs.getDocument({
    data: input,
    cMapUrl: assets + "cmaps/",
    standardFontDataUrl: assets + "standard_fonts/",
    iccUrl: assets + "iccs/",
    wasmUrl: assets + "wasm/",
    useSystemFonts: false,
  });
  const canvas = document.createElement("canvas");
  const workers: Worker[] = [];
  const pending = new Set<(error: unknown) => void>();
  // Two WASM heaps are worthwhile only on capable desktops with ordinary-sized pages.
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const parallel = opts.format === "avif" && navigator.hardwareConcurrency >= 4 &&
    (memory === undefined || memory >= 4) && matchMedia("(pointer: fine)").matches;
  const batch: ImageData[] = [];
  let cancelRender: (() => void) | undefined;
  const abort = () => {
    cancelRender?.();
    for (const reject of pending) reject(signal.reason);
    void task.destroy();
  };
  signal.addEventListener("abort", abort);
  try {
    const pdf = await task.promise;
    const toc = opts.bookmarks ? await outlineHtml(pdf) : "";
    const writer = htmlWriter(opts, title, toc, tocLabel, display);
    let written = 0;
    async function flush() {
      signal.throwIfAborted();
      const buffers = await Promise.all(batch.map((image, i) => {
        const encoder = workers[i] ??= new Worker(
          new URL("./imageEncoder.worker.ts", import.meta.url), { type: "module" },
        );
        return new Promise<ArrayBuffer>((resolve, reject) => {
          pending.add(reject);
          encoder.onmessage = ({ data }) => typeof data === "string" ? reject(new Error(data)) : resolve(data);
          encoder.onerror = (e) => reject(new Error(e.message));
          encoder.postMessage({ image, format: opts.format, quality: opts.quality }, [image.data.buffer]);
        });
      }));
      pending.clear();
      // Workers can finish out of order. Keep the HTML, ZIP and bookmarks in PDF order.
      for (const [i, bytes] of buffers.entries()) {
        signal.throwIfAborted();
        await writer.page(++written, batch[i].height, bytes);
        signal.throwIfAborted();
        progress(written, pdf.numPages);
      }
      batch.length = 0;
    }
    for (let n = 1; n <= pdf.numPages; n++) {
      signal.throwIfAborted();
      const page = await pdf.getPage(n);
      const viewport = page.getViewport({ scale: opts.width / page.getViewport({ scale: 1 }).width });
      const height = Math.max(1, Math.ceil(viewport.height));
      if (height > 16383 || height * opts.width > 16_000_000) throw new Error("Page too large");
      const pair = parallel && height * opts.width <= 4_000_000;
      if (!pair && batch.length) await flush();
      signal.throwIfAborted();
      canvas.width = opts.width;
      canvas.height = height;
      const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true })!;
      const render = page.render({ canvas, canvasContext: ctx, viewport });
      cancelRender = () => render.cancel();
      await render.promise;
      cancelRender = undefined;
      const image = ctx.getImageData(0, 0, canvas.width, height);
      canvas.width = 0;
      page.cleanup();
      signal.throwIfAborted();
      batch.push(image);
      if (!pair || batch.length === 2 || n === pdf.numPages) await flush();
    }
    return writer.finish();
  } finally {
    signal.removeEventListener("abort", abort);
    for (const worker of workers) worker.terminate();
    canvas.width = 0;
    if (!signal.aborted) await task.destroy();
  }
}
