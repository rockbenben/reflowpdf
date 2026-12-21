import { Zip, ZipPassThrough, strToU8 } from "fflate";
import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";

import { selectHtmlPages } from "./htmlPageRange.js";
import { NAVIGATION_SCRIPT, NAVIGATION_SCRIPT_HASH } from "./readerNavigation.js";

declare const __PDFJS_ASSETS__: string;

export interface HtmlOptions {
  format: "avif" | "webp" | "jpeg";
  width: number;
  quality: number;
  zip: boolean;
  bookmarks: boolean;
  pageRange?: string;
}

function escapeHtml(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

// Only copy internal page targets. Never embed PDF actions, URLs or markup.
export async function outlineHtml(pdf: PDFDocumentProxy, outputPage?: (sourcePage: number) => number | undefined) {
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
      const number = page >= 0 && page < pdf.numPages ? (outputPage ? outputPage(page + 1) : page + 1) : undefined;
      if (number !== undefined) {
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
  navigation?: { page: string; go: string; size: string; fit: string; actual: string };
}

export interface ReaderLanguage {
  lang: string;
  dir: "ltr" | "rtl";
  name: string;
  labels: Record<"language" | "toc" | "display" | "original" | "dark" | "gray" | "page" | "go" | "size" | "fit" | "actual", string>;
}

export interface ReaderLanguages { initial: string; options: readonly ReaderLanguage[] }

const defaultDisplayLabels: ReaderDisplayLabels = {
  label: "Display", original: "Original", dark: "Dark", grayscale: "Dark grayscale",
};

const defaultNavigation = { page: "Page", go: "Go", size: "Page size", fit: "Fit width", actual: "Original size" };

// The offline reader needs no script for switching modes. Only this fixed, CSP-pinned
// script may run, to remember the choice where local-file storage is available.
const DISPLAY_SCRIPT = "(()=>{const group=document.getElementById('display-mode'),modes=Array.from(group.querySelectorAll('input')),key='reflowpdf-reader-display';try{const mode=modes.find(input=>input.value===localStorage.getItem(key));if(mode)mode.checked=true}catch{}group.addEventListener('change',event=>{const mode=event.target;if(!modes.includes(mode)||!mode.checked)return;try{localStorage.setItem(key,mode.value)}catch{}})})();";
const DISPLAY_SCRIPT_HASH = "sha256-s2Bz0eyUmJQyhKYlgH8O3QO8X/Iztn6mL3BQEFCt59E=";

const LANGUAGE_SCRIPT = "(()=>{const select=document.getElementById('reader-language'),data=JSON.parse(select.dataset.readerLanguages),root=document.documentElement,key='reflowpdf-reader-language';root.classList.add('reader-language-ready');function apply(lang){const entry=data.find(item=>item.lang===lang);if(!entry)return false;select.value=entry.lang;root.lang=entry.lang;root.dir=entry.dir;for(const node of document.querySelectorAll('[data-reader-text]'))node.textContent=entry.labels[node.dataset.readerText];for(const node of document.querySelectorAll('[data-reader-label]'))node.setAttribute('aria-label',entry.labels[node.dataset.readerLabel]+(node.dataset.readerLabel==='page'?' 1':''));for(const node of document.querySelectorAll('[data-reader-title]'))node.title=entry.labels[node.dataset.readerTitle];return true;}try{const saved=localStorage.getItem(key);if(saved&&saved!==select.value)apply(saved)}catch{}select.addEventListener('change',()=>{if(apply(select.value))try{localStorage.setItem(key,select.value)}catch{}});})();";
const LANGUAGE_SCRIPT_HASH = "sha256-fYB4ceAYJEygS1MGz0zMFLK2ODDgLZ4o2d2Gj+PNX4o=";

export function htmlWriter(
  opts: HtmlOptions, title: string, toc: string, tocLabel: string, display = defaultDisplayLabels,
  book?: { pageCount: number; id: string }, languages?: ReaderLanguages,
) {
  const labels = display.navigation ?? defaultNavigation;
  const initialLanguage = languages?.options.find(item => item.lang === languages.initial);
  const languageOptions = initialLanguage && languages && languages.options.length > 1 ? languages.options : undefined;
  const scriptPolicy = [DISPLAY_SCRIPT_HASH, ...(book ? [NAVIGATION_SCRIPT_HASH] : []),
    ...(languageOptions ? [LANGUAGE_SCRIPT_HASH] : [])].map(hash => "'" + hash + "'").join(" ");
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
  html.push(`<!doctype html><html${initialLanguage ? ` lang="${escapeHtml(initialLanguage.lang)}" dir="${initialLanguage.dir === "rtl" ? "rtl" : "ltr"}"` : ' dir="auto"'}><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data: file:; style-src 'unsafe-inline'; script-src ${scriptPolicy}">
<title>${escapeHtml(title)}</title><style>
html{background:var(--reader-bg,#f0f3f7)}
body{margin:0 auto;max-width:${opts.width}px;background:var(--reader-bg,#f0f3f7);color:var(--reader-text,#111820);font:16px/1.6 system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased}
main{overflow-x:auto;padding-bottom:2.5rem}
img{display:block;width:100%;height:auto;margin:0 auto 12px;background:#fff;box-shadow:0 1px 4px rgba(17,24,32,.08)}
@media(min-width:480px){main>img{border-radius:4px}}
nav{margin:0 0 12px;padding:0;background:var(--reader-surface,#fff);border:1px solid var(--reader-frame,#dce3ea);border-radius:.85rem;box-shadow:0 1px 3px rgba(17,24,32,.05);overflow-wrap:anywhere}
.toc-head{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:.5rem;padding:.85rem 1rem;background:var(--reader-surface,#fff);border-bottom:1px solid var(--reader-frame,#dce3ea)}
.toc-head strong{font-size:.9375rem;font-weight:700;color:var(--reader-text,#111820)}
.toc-close{display:grid;place-items:center;min-width:34px;min-height:34px;border-radius:.45rem;color:var(--reader-muted,#55626e);font-size:1.25rem;line-height:1;cursor:pointer}
.toc-close:hover{background:var(--reader-hover,#e5ecf4);color:var(--reader-text,#111820)}
#toc>ul{padding:.5rem .75rem 1rem}
nav ul{list-style:none;margin:0;padding-inline-start:0}
nav ul ul{margin-top:.15rem;padding-inline-start:.85rem;border-inline-start:1px solid var(--reader-frame,#dce3ea)}
nav li{margin:.1rem 0}
nav a{display:flex;justify-content:space-between;align-items:baseline;gap:1em;padding:.35rem .5rem;border-radius:.45rem;color:var(--reader-link,#1664c0);text-decoration:none}
nav a:hover{background:var(--reader-hover,#e5ecf4)}
nav a:focus-visible{outline:2px solid var(--reader-link,#1664c0);outline-offset:-2px}
nav a[aria-current="location"]{background:var(--reader-active,#ebf3fc);color:var(--reader-active-text,#12519c);font-weight:600}
nav a[aria-current="location"] span{color:var(--reader-active-text,#12519c)}
@media(forced-colors:active){nav a[aria-current="location"]{outline:2px solid Highlight;outline-offset:-2px}}
nav span{color:var(--reader-muted,#55626e);font-size:.875rem;font-variant-numeric:tabular-nums;flex:none}
.toc-toggle,.toc-wide-toggle{position:relative;display:flex;align-self:flex-end;margin-inline-end:auto}
.toc-toggle input,.toc-wide-toggle input{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.toc-toggle>span,.toc-wide-toggle>span{position:relative;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:.35rem;min-height:38px;min-width:38px;padding:.2rem .52rem;border:1px solid var(--reader-frame,#dce3ea);border-radius:.6rem;background:var(--reader-track,#eef2f6);color:var(--reader-text,#111820);font-size:.75rem;font-weight:600;cursor:pointer;white-space:nowrap}
@media(hover:hover){.toc-toggle:hover>span,.toc-wide-toggle input:checked:hover+span{background:var(--reader-hover,#e5ecf4)}.toc-wide-toggle:hover>span{filter:brightness(.96)}}
.toc-toggle input:checked+span{color:var(--reader-active-text,#12519c);background:var(--reader-active,#ebf3fc);border-color:var(--reader-active,#ebf3fc)}
.toc-toggle input:focus-visible+span,.toc-wide-toggle input:focus-visible+span{outline:2px solid var(--reader-link,#1664c0);outline-offset:-2px}
@media(forced-colors:active){.toc-toggle input:checked+span,.toc-wide-toggle input:not(:checked)+span{border-color:Highlight;color:HighlightText;background:Highlight;forced-color-adjust:none}}
@media(min-width:1080px){
  body.has-toc{display:grid;grid-template-columns:clamp(232px,22vw,280px) minmax(0,1fr);column-gap:18px;align-items:start;max-width:calc(${opts.width}px + clamp(232px,22vw,280px) + 50px);padding-inline:16px;box-sizing:border-box}
  body.has-toc #toc{grid-column:1;grid-row:1/3;position:sticky;top:.75rem;max-height:calc(100dvh - 1.5rem);overflow-y:auto;overscroll-behavior:contain;margin:.5rem 0 1.5rem;padding:0;border-radius:.85rem}
  body.has-toc .reader-bar{grid-column:2;grid-row:1}
  body.has-toc .reader-tools{margin-inline:auto 0;max-width:100%}
  body.has-toc main{grid-column:2;grid-row:2;min-width:0}
  .toc-toggle,.toc-close,.toc-backdrop{display:none}
  .toc-wide-toggle>span{color:var(--reader-active-text,#12519c);background:var(--reader-active,#ebf3fc);border-color:var(--reader-active,#ebf3fc)}
  .toc-wide-toggle input:checked+span{color:var(--reader-text,#111820);background:var(--reader-track,#eef2f6);border-color:var(--reader-frame,#dce3ea)}
  html:has(#toc-collapse:checked) body.has-toc{display:block;max-width:${opts.width}px;padding-inline:0}
  html:has(#toc-collapse:checked) body.has-toc #toc{display:none}
  html:has(#toc-collapse:checked) body.has-toc .reader-tools{margin-inline:auto .5rem;max-width:calc(100% - 1rem)}
}
@media(max-width:1079px){
  /* Without the navigation script, keep bookmarks in flow and use native links. */
  html:not(.drawer-ready) .toc-head{position:static}
  .toc-wide-toggle,.toc-toggle,.toc-close,.toc-backdrop{display:none}
  html.drawer-ready .toc-toggle{display:flex}
  html.drawer-ready .toc-close{display:grid}
  html:has(body.has-toc){scrollbar-gutter:stable}
  html.drawer-ready body .toc-backdrop{display:block;position:fixed;inset:0;z-index:19;background:rgba(17,24,32,.45);opacity:0;pointer-events:none;overscroll-behavior:none;touch-action:none}
  html.drawer-ready body #toc{position:fixed;inset-block:0;inset-inline-start:0;z-index:20;width:min(300px,84vw);max-width:100%;margin:0;padding:0;border:0;border-inline-end:1px solid var(--reader-frame,#dce3ea);border-radius:0 .9rem .9rem 0;box-shadow:0 12px 32px rgba(17,24,32,.25);overflow-y:auto;overscroll-behavior:contain;transform:translateX(-105%);visibility:hidden}
  html.drawer-ready body:dir(rtl) #toc{border-radius:.9rem 0 0 .9rem;transform:translateX(105%)}
  html.drawer-ready:has(#toc-open:checked),html.drawer-ready:has(#toc-open:checked) body{overflow:hidden}
  html.drawer-ready:has(#toc-open:checked) body.has-toc .toc-backdrop{opacity:1;pointer-events:auto}
  html.drawer-ready:has(#toc-open:checked) body.has-toc #toc{transform:translateX(0);visibility:visible}
  @media(prefers-reduced-motion:no-preference){
    body.has-toc .toc-backdrop{transition:opacity .22s ease}
    body.has-toc #toc{transition:transform .22s ease,visibility .22s ease}
  }
}
.top{position:fixed;bottom:max(1rem,env(safe-area-inset-bottom,1rem));inset-inline-end:1rem;z-index:2;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--reader-fab,#1664c0);color:#fff;font-size:1.125rem;line-height:1;text-decoration:none;box-shadow:0 4px 14px rgba(17,24,32,.22);border:1px solid transparent}
.top:hover{filter:brightness(1.08)}
.top:focus-visible{outline:2px solid var(--reader-link,#1664c0);outline-offset:3px}
@media(forced-colors:active){.top{border-color:CanvasText}}
.reader-bar{container:reader-bar/inline-size;position:sticky;top:0;z-index:1;width:100%;min-width:0;padding-top:.5rem;margin-bottom:.75rem;pointer-events:none}
.reader-tools{display:flex;column-gap:.45rem;row-gap:.4rem;justify-content:flex-end;flex-wrap:wrap;align-items:flex-end;box-sizing:border-box;width:max-content;max-width:calc(100% - 1rem);min-width:0;margin-inline:auto .5rem;padding:6px 9px;border:1px solid var(--reader-frame,#dce3ea);border-radius:.9rem;background:var(--reader-surface,#fff);background:color-mix(in srgb,var(--reader-surface,#fff) 92%,transparent);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 1px 2px rgba(17,24,32,.05),0 8px 24px -10px rgba(17,24,32,.14);pointer-events:auto}
.reader-tools.is-hidden:not(:focus-within){transform:translateY(calc(-100% - 1rem))}
html.drawer-ready:has(#toc-open:checked) .reader-tools{transform:none}
.display,.reader-jump{min-width:0;max-width:100%;margin:0;padding:0;border:0}
.display input{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.reader-group-heading{display:block;max-width:100%;box-sizing:border-box;margin-block:0 4px;padding-inline:.3rem;color:var(--reader-muted,#55626e);font-size:.6875rem;font-weight:650;line-height:1.2;white-space:nowrap;overflow-wrap:anywhere}
.display-options{display:flex;gap:2px;padding:3px;border-radius:.6rem;background:var(--reader-track,#eef2f6);font-size:.75rem;line-height:1.25}
.r-ico{display:none;flex:none}
:dir(rtl) .r-flip{transform:scaleX(-1)}
.display label{position:relative;min-width:0;display:flex}
.display label .r-opt{position:relative;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:.35rem;min-height:32px;min-width:34px;padding:.2rem .42rem;text-align:center;white-space:nowrap;border:1px solid transparent;border-radius:.45rem;cursor:pointer;color:var(--reader-text,#111820)}
@media(hover:hover){.display label:hover .r-opt{background:var(--reader-hover,#e5ecf4)}}
.display input:checked+.r-opt{color:var(--reader-active-text,#12519c);background:var(--reader-active,#ebf3fc);font-weight:650;box-shadow:0 1px 2px rgba(17,24,32,.08)}
.display input:focus-visible+.r-opt,.reader-jump :focus-visible,.reader-language select:focus-visible{outline:2px solid var(--reader-link,#1664c0);outline-offset:-2px}
.reader-language select:focus-visible{border-color:var(--reader-link,#1664c0)}
@media(forced-colors:active){.display input:checked+.r-opt{border-color:Highlight;color:HighlightText;background:Highlight;forced-color-adjust:none}.reader-language select{border-color:ButtonBorder}.reader-language-icon,.reader-language-caret{color:ButtonText}}
.reader-language{min-width:0;max-width:100%;display:none}
html.reader-language-ready .reader-language{display:grid}
.reader-language-controls{display:flex;align-items:center;min-height:38px;max-width:100%}
.reader-language-box{position:relative;display:inline-flex;align-items:center;max-width:100%;min-width:0}
.reader-language-icon,.reader-language-caret{position:absolute;pointer-events:none;color:var(--reader-muted,#55626e)}
.reader-language-icon{inset-inline-start:.45rem}
.reader-language-caret{inset-inline-end:.4rem}
.reader-language select{appearance:none;-webkit-appearance:none;field-sizing:content;box-sizing:border-box;min-height:32px;max-width:min(100%,10rem);border:1px solid var(--reader-frame,#dce3ea);border-radius:.45rem;background:var(--reader-surface,#fff);color:var(--reader-text,#111820);font:inherit;font-size:.75rem;font-weight:500;line-height:1.25;padding:.2rem 1.45rem .2rem 1.6rem;padding-inline:1.6rem 1.45rem;cursor:pointer;text-overflow:ellipsis}
@media(hover:hover){.reader-language select:hover{background:var(--reader-hover,#e5ecf4)}}
.reader-language option{background:var(--reader-surface,#fff);color:var(--reader-text,#111820)}
.reader-jump:not([hidden]){display:grid}
.reader-jump-controls{display:flex;align-items:center;gap:.3rem;font-size:.75rem;white-space:nowrap;min-height:38px}
.reader-jump input,.reader-jump button{box-sizing:border-box;min-height:32px;border-radius:.45rem;font:inherit;color:inherit}
.reader-jump input{appearance:textfield;width:calc(max(2ch,var(--reader-digits,2ch)) + 1.05rem);border:1px solid var(--reader-frame,#dce3ea);padding-inline:.28rem;text-align:center;background:var(--reader-surface,#fff);color:var(--reader-text,#111820)}
.reader-jump input::-webkit-inner-spin-button,.reader-jump input::-webkit-outer-spin-button{appearance:none;margin:0}
.reader-jump input::placeholder{color:var(--reader-muted,#55626e);opacity:1}
.reader-jump input:focus-visible{border-color:var(--reader-link,#1664c0)}
.reader-jump button{position:relative;display:inline-flex;align-items:center;justify-content:center;min-width:36px;border:1px solid transparent;cursor:pointer;padding-inline:.55rem;background:var(--reader-active,#ebf3fc);color:var(--reader-active-text,#12519c);font-weight:650}
@media(hover:hover){.reader-jump button:hover{filter:brightness(.96)}}
.reader-jump [dir=ltr]{font-variant-numeric:tabular-nums;color:var(--reader-muted,#55626e)}
@container reader-bar (min-width:41rem){
  #reader-size,.reader-jump,.reader-language{border-inline-start:1px solid var(--reader-frame,#dce3ea);padding-inline-start:.45rem}
}
@container reader-bar (max-width:67.99rem){
  .r-ico{display:block}
  .r-lbl{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
  .display label .r-opt{padding:.2rem .35rem;min-width:34px}
  .toc-toggle>span,.toc-wide-toggle>span{padding:.2rem .45rem}
  .reader-jump button{padding-inline:.4rem;min-width:34px}
}
@container reader-bar (max-width:40.99rem){
  .reader-group-heading{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
  .reader-tools{width:calc(100% - 1rem);margin-inline:auto;align-items:center;justify-content:space-between;padding:5px 7px;column-gap:.35rem;row-gap:.35rem}
  .reader-language-controls,.reader-jump-controls{min-height:34px}
  .reader-language select{max-width:min(100%,9.5rem);padding-inline:1.5rem 1.35rem}
  .reader-language-icon{inset-inline-start:.4rem}
  .reader-language-caret{inset-inline-end:.35rem}
  .toc-toggle{align-self:center;margin-inline-end:0}
  .toc-toggle>span{min-height:34px;min-width:34px;padding:.2rem .4rem}
}
@media(pointer:coarse){
  .display label .r-opt,.reader-jump input,.reader-jump button,.reader-language select,.toc-close{min-height:44px}
  .display label .r-opt,.reader-jump button,.toc-close{min-width:44px}
  .toc-toggle>span,.toc-wide-toggle>span{min-height:50px;min-width:44px}
  .reader-jump-controls,.reader-language-controls{min-height:50px}
}
@media(prefers-reduced-motion:no-preference){
  .reader-tools{transition:transform .2s ease}
  .display label .r-opt,.reader-jump button,.reader-language select,nav a,.top,.toc-toggle>span,.toc-wide-toggle>span,.toc-close{transition:background-color .15s ease,color .15s ease,filter .15s ease}
}
@media screen{
  img,nav{scroll-margin-top:var(--reader-offset,9rem)}
  html:has(#reader-size input[value=actual]:checked) main>img{width:var(--reader-original-width)}
  html:has(#reader-size input[value=actual]:checked) main{direction:ltr}

  html:has(#display-mode input:is([value=dark],[value=gray]):checked){color-scheme:dark;--reader-bg:#14171a;--reader-surface:#1e2328;--reader-track:#15191d;--reader-text:#eef2f6;--reader-link:#78b9ff;--reader-frame:#36404a;--reader-muted:#a4b2c0;--reader-hover:#2a333c;--reader-active:#1f3a56;--reader-active-text:#d6ebff;--reader-fab:#2b74c9}
  html:has(#display-mode input[value=dark]:checked) main>img{filter:invert(.9) hue-rotate(180deg)}
  html:has(#display-mode input[value=gray]:checked) main>img{filter:grayscale(1) invert(.9)}
  html:has(#display-mode input:is([value=dark],[value=gray]):checked) .display input:checked+.r-opt{box-shadow:none}
  @media(hover:hover){html:has(#display-mode input:is([value=dark],[value=gray]):checked) .reader-jump button:hover,html:has(#display-mode input:is([value=dark],[value=gray]):checked) .toc-wide-toggle:hover>span{filter:brightness(1.12)}}
}
@media print{html,body,body.has-toc{display:block;max-width:none;padding:0;background:white}main{padding:0;overflow:visible}nav,.top,.reader-bar,.reader-tools,.toc-backdrop{display:none}img{margin:0;border-radius:0;box-shadow:none;break-after:page}}
</style></head><body id="reader-top"${toc ? ' class="has-toc"' : ""} style="--reader-original-width:${opts.width}px">
<div class="reader-bar"><div class="reader-tools" id="reader-tools">
${toc ? `<label class="toc-toggle"><input type="checkbox" id="toc-open"><span title="${escapeHtml(tocLabel)}"${languageOptions ? ' data-reader-title="toc"' : ""}><svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15"><path d="M2.5 4h11M2.5 8h11M2.5 12h7.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span class="r-lbl" data-reader-text="toc">${escapeHtml(tocLabel)}</span></span></label>
<label class="toc-wide-toggle"><input type="checkbox" id="toc-collapse"><span title="${escapeHtml(tocLabel)}"${languageOptions ? ' data-reader-title="toc"' : ""}><svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15"><rect x="2" y="2.5" width="12" height="11" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6 2.5v11" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><span class="r-lbl" data-reader-text="toc">${escapeHtml(tocLabel)}</span></span></label>` : ""}
<fieldset class="display" id="display-mode" dir="auto"><legend class="reader-group-heading">${languageOptions ? `<span data-reader-text="display">${escapeHtml(display.label)}</span>` : escapeHtml(display.label)}</legend><div class="display-options">
<label><input type="radio" name="display-mode" value="original" checked><span class="r-opt" title="${escapeHtml(display.original)}"${languageOptions ? ' data-reader-title="original"' : ""}><svg class="r-ico" aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="3"/><path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1.05 1.05M11.35 11.35l1.05 1.05M12.4 3.6l-1.05 1.05M4.65 11.35L3.6 12.4"/></svg><span class="r-lbl" data-reader-text="original">${escapeHtml(display.original)}</span></span></label>
<label><input type="radio" name="display-mode" value="dark"><span class="r-opt" title="${escapeHtml(display.dark)}"${languageOptions ? ' data-reader-title="dark"' : ""}><svg class="r-ico" aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12.7 9.8A5.2 5.2 0 0 1 6.2 3.3a5.4 5.4 0 1 0 6.5 6.5Z"/></svg><span class="r-lbl" data-reader-text="dark">${escapeHtml(display.dark)}</span></span></label>
<label><input type="radio" name="display-mode" value="gray"><span class="r-opt" title="${escapeHtml(display.grayscale)}"${languageOptions ? ' data-reader-title="gray"' : ""}><svg class="r-ico" aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="5.5"/><path d="M8 2.5a5.5 5.5 0 0 1 0 11Z" fill="currentColor" stroke="none"/></svg><span class="r-lbl" data-reader-text="gray">${escapeHtml(display.grayscale)}</span></span></label>
</div></fieldset>
${book ? `<fieldset class="display" id="reader-size" dir="auto"><legend class="reader-group-heading">${languageOptions ? `<span data-reader-text="size">${escapeHtml(labels.size)}</span>` : escapeHtml(labels.size)}</legend><div class="display-options">
<label><input type="radio" name="reader-size" value="fit" checked><span class="r-opt" title="${escapeHtml(labels.fit)}"${languageOptions ? ' data-reader-title="fit"' : ""}><svg class="r-ico" aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3.5v9M14 3.5v9M4.5 8h7M6.5 6L4.5 8l2 2M9.5 6l2 2-2 2"/></svg><span class="r-lbl" data-reader-text="fit">${escapeHtml(labels.fit)}</span></span></label>
<label><input type="radio" name="reader-size" value="actual"><span class="r-opt" title="${escapeHtml(labels.actual)}"${languageOptions ? ' data-reader-title="actual"' : ""}><svg class="r-ico" aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5.5L5 4.2v7.6M11 5.5l1.5-1.3v7.6"/><circle cx="8" cy="6.25" r=".75" fill="currentColor" stroke="none"/><circle cx="8" cy="9.75" r=".75" fill="currentColor" stroke="none"/></svg><span class="r-lbl" data-reader-text="actual">${escapeHtml(labels.actual)}</span></span></label>
</div></fieldset>
<form class="reader-jump" id="reader-jump" data-book="${escapeHtml(book.id)}" style="--reader-digits:${String(book.pageCount).length}ch" hidden dir="auto">
<label class="reader-group-heading" for="reader-page">${languageOptions ? `<span data-reader-text="page">${escapeHtml(labels.page)}</span>` : escapeHtml(labels.page)}</label><div class="reader-jump-controls"><input id="reader-page" type="number" inputmode="numeric" min="1" max="${book.pageCount}" required placeholder="1" dir="ltr">
<span dir="ltr">/ ${book.pageCount}</span><button title="${escapeHtml(labels.go)}"${languageOptions ? ' data-reader-title="go"' : ""}><svg class="r-ico r-flip" aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8h9M9 4.5L12.5 8 9 11.5"/></svg><span class="r-lbl" data-reader-text="go">${escapeHtml(labels.go)}</span></button></div></form>` : ""}
${languageOptions ? `<label class="reader-language">
<span class="reader-group-heading" data-reader-text="language">${escapeHtml(initialLanguage!.labels.language)}</span>
<span class="reader-language-controls"><span class="reader-language-box">
<svg class="reader-language-icon" aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="5.5"/><path d="M2.5 8h11M8 2.5a8.5 8.5 0 0 1 0 11M8 2.5a8.5 8.5 0 0 0 0 11"/></svg>
<select id="reader-language" title="${escapeHtml(initialLanguage!.labels.language)}" data-reader-title="language" data-reader-languages="${escapeHtml(JSON.stringify(languageOptions))}" dir="auto">
${languageOptions.map(item => `<option value="${escapeHtml(item.lang)}" lang="${escapeHtml(item.lang)}"${item === initialLanguage ? " selected" : ""}>${escapeHtml(item.name)}</option>`).join("")}
</select>
<svg class="reader-language-caret" aria-hidden="true" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>
</span></span></label>` : ""}
</div></div><script>${DISPLAY_SCRIPT}</script>`);
  if (toc) html.push(`<label id="toc-backdrop" class="toc-backdrop" for="toc-open" aria-hidden="true"></label>
<nav id="toc"${languageOptions ? ' data-reader-label="toc"' : ""} aria-label="${escapeHtml(tocLabel)}"><div class="toc-head"><strong${languageOptions ? ' data-reader-text="toc"' : ""}>${escapeHtml(tocLabel)}</strong><label class="toc-close" for="toc-open" aria-label="×">×</label></div>${toc}</nav>
<a class="top" href="#reader-top"${languageOptions ? ' data-reader-label="page"' : ""} aria-label="${escapeHtml(labels.page)} 1">↑</a>`);
  if (languageOptions) html.push(`<script>${LANGUAGE_SCRIPT}</script>`);
  html.push('<main id="reader-pages">');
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
      html.push("</main>", book ? `<script>${NAVIGATION_SCRIPT}</script>` : "", "</body></html>");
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
  display?: ReaderDisplayLabels, languages?: ReaderLanguages,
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
    const pages = selectHtmlPages(opts.pageRange ?? "", pdf.numPages);
    const outputPage = new Map(pages.map((page, i) => [page, i + 1]));
    const toc = opts.bookmarks ? await outlineHtml(pdf, page => outputPage.get(page)) : "";
    // Storage on file URLs can be shared by unrelated files. Use a generated
    // export identity rather than the document title, URL or PDF metadata.
    const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, "0")).join("");
    const writer = htmlWriter(opts, title, toc, tocLabel, display, { pageCount: pages.length, id }, languages);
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
        progress(written, pages.length);
      }
      batch.length = 0;
    }
    for (const [i, n] of pages.entries()) {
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
      if (!pair || batch.length === 2 || i === pages.length - 1) await flush();
    }
    return writer.finish();
  } finally {
    signal.removeEventListener("abort", abort);
    for (const worker of workers) worker.terminate();
    canvas.width = 0;
    if (!signal.aborted) await task.destroy();
  }
}
