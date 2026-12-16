/**
 * Web Worker that runs the k2pdfopt WASM engine off the main thread.
 *
 * It imports the Emscripten glue (k2pdfopt.mjs) from the URL given in each job
 * (so the host app controls where the .wasm is served from), caches the module
 * factory, reports the engine bytes as they arrive (engineBytes) and streams
 * per-page progress parsed from k2pdfopt's stdout.
 *
 * Build this as a module worker: new Worker(url, { type: "module" }).
 */
/// <reference lib="webworker" />
import { optionsToArgs } from "./flags.js";
import { loadEngineBytes, loadEngineParts, type EnginePart, type EngineLoadOptions } from "./engineBytes.js";
declare const __ENGINE_PARTS__: EnginePart[];
import type { MainToWorker, WorkerToMain } from "./protocol.js";
// hybrid.js / segmentPdf.js / pdfCompose.js are imported lazily inside the hybrid
// branch below so pdf.js + pdf-lib stay out of the worker payload for the other
// three modes (magnify / preserve / reflow), which never touch them.

interface K2Module {
  FS: {
    writeFile(p: string, d: Uint8Array): void;
    readFile(p: string): Uint8Array;
    unlink(p: string): void;
  };
  callMain(args: string[]): number;
}
type K2Factory = (opts?: Record<string, unknown>) => Promise<K2Module>;

// Cache the module factory per URL (not a single global) so different moduleUrls
// load independently; drop the entry if loading fails so a retry isn't poisoned
// by a cached rejected promise.
const factoryCache = new Map<string, Promise<K2Factory>>();
function loadFactory(moduleUrl: string): Promise<K2Factory> {
  let p = factoryCache.get(moduleUrl);
  if (!p) {
    p = import(
      /* webpackIgnore: true */ /* turbopackIgnore: true */ /* @vite-ignore */ moduleUrl
    )
      .then((m) => m.default as K2Factory)
      .catch((e) => {
        factoryCache.delete(moduleUrl);
        throw e;
      });
    factoryCache.set(moduleUrl, p);
  }
  return p;
}

const post = (msg: WorkerToMain, transfer?: Transferable[]) =>
  (self as DedicatedWorkerGlobalScope).postMessage(msg, transfer ?? []);

self.addEventListener("message", async (ev: MessageEvent<MainToWorker>) => {
  const job = ev.data;
  if (job?.type !== "convert") return;
  const { id, input, opts, moduleUrl } = job;
  // Set once the engine has reported that it cannot read the document. k2pdfopt
  // answers an unreadable file by retrying the read for ever — "** ERROR
  // reading page N from ..." with N climbing and no exit code — so the first
  // such line is reported to the main thread, which terminates this worker.
  let readError = false;
  // Set once the engine's summary shows a word count. k2pdfopt ends a run with
  // "3 pages (917 words) written to …" for a document that has a text layer,
  // and with a plain "1 pages written to …" for one that has none (a scan).
  let sawWords = false;
  try {
    // Lossless column split runs purely via pdf-lib without touching the 36MB
    // k2pdfopt WASM binary — check it before loading the engine.
    if (opts.layout === "split") {
      const { splitPdfColumns } = await import("./columnSplit.js");
      const inBytes = new Uint8Array(input);
      const out = await splitPdfColumns(inBytes, opts.split, (page, total) =>
        post({ type: "progress", id, page, total }),
      );
      const buf = out.slice().buffer;
      post({ type: "done", id, output: buf }, [buf]);
      return;
    }

    // Phase 1 — bring the engine up. A failure here is the environment's fault
    // (no network, a host that serves the wrong bytes, blocked storage), not
    // the document's, so it is reported under its own marker and the UI can
    // say "your file is fine" instead of blaming it.
    let Module: K2Module;
    try {
      const createK2 = await loadFactory(moduleUrl);
      // We fetch the wasm ourselves so its arrival can be reported and cached;
      // passing it in as wasmBinary (with locateFile pinned to the same URL) keeps
      // the glue from starting a second, unreported download of its own.
      const loadOptions: EngineLoadOptions = {
        onProgress: (loaded, total, source) => post({ type: "engine", id, loaded, total, source }),
      };
      const wasmBinary = typeof __ENGINE_PARTS__ !== "undefined" && __ENGINE_PARTS__.length
        ? await loadEngineParts(moduleUrl, __ENGINE_PARTS__, loadOptions)
        : await loadEngineBytes(new URL("k2pdfopt.wasm", moduleUrl).href, loadOptions);
      Module = await createK2({
        noInitialRun: true,
        wasmBinary,
        locateFile: (path: string) => new URL(path, moduleUrl).href,
        print: (s: string) => {
          if (!readError && /ERROR reading page/.test(s)) {
            readError = true;
            post({ type: "error", id, message: "document unreadable" });
            return;
          }
          if (opts.layout === "hybrid") return; // convertHybrid drives band-level progress
          const m = /SOURCE PAGE (\d+) of (\d+)/.exec(s);
          if (m) post({ type: "progress", id, page: +m[1], total: +m[2] });
          if (/\(\d+ words\)/.test(s)) sawWords = true;
        },
        printErr: () => {},
      });
    } catch (e) {
      post({
        type: "error",
        id,
        message: `engine load failed: ${e instanceof Error ? e.message : String(e)}`,
      });
      return;
    }

    const runK2 = (args: string[], inBytes: Uint8Array): Uint8Array => {
      Module.FS.writeFile("/in.pdf", inBytes);
      try { Module.FS.unlink("/out.pdf"); } catch { /* first run: no prior output */ }
      const rc = Module.callMain(["-x", ...args, "-o", "/out.pdf", "/in.pdf"]);
      if (rc) throw new Error(`k2pdfopt exited with code ${rc}`);
      const o = Module.FS.readFile("/out.pdf");
      if (!o || o.length === 0) throw new Error("k2pdfopt produced no output");
      return o;
    };

    if (opts.layout === "hybrid") {
      // Lazy chunk: only a hybrid conversion pulls pdf.js (segmentPdf) + pdf-lib
      // (pdfCompose) over the wire.
      const [{ convertHybrid }, { extractDocText }, { mergePdfs }] = await Promise.all([
        import("./hybrid.js"),
        import("./segmentPdf.js"),
        import("./pdfCompose.js"),
      ]);
      const inBytes = new Uint8Array(input);
      const out = await convertHybrid(inBytes, { device: opts.device }, {
        extractDocText,
        runK2,
        mergePdfs,
        onProgress: (done, total) => post({ type: "progress", id, page: done, total }),
        onNotice: (code) => post({ type: "notice", id, code }),
      });
      const buf = out.slice().buffer;
      post({ type: "done", id, output: buf }, [buf]);
      return;
    }

    const inBytes = new Uint8Array(input);
    let out = runK2(optionsToArgs(opts), inBytes);
    // "Reflow text" needs text to re-flow. On a scan (no text layer) the engine
    // just scales the page, which both loses the scan's own pixels (the page
    // is re-rasterised smaller) and is not what the user picked. Run it as
    // "Magnify" instead — the same fallback the hybrid mode uses — so the
    // result really is the magnified page the notice promises.
    if (opts.layout === "reflow" && !sawWords) {
      post({ type: "notice", id, code: "noTextLayerFallback" });
      try {
        out = runK2(optionsToArgs({ layout: "magnify", device: opts.device }), inBytes);
      } catch {
        // keep the reflow output if the magnify pass fails
      }
    }
    // copy into a fresh ArrayBuffer we can transfer
    const buf = out.slice().buffer;
    post({ type: "done", id, output: buf }, [buf]);
  } catch (e) {
    post({ type: "error", id, message: e instanceof Error ? e.message : String(e) });
  }
});
