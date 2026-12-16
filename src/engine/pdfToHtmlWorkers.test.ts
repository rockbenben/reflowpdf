import { afterEach, expect, it, vi } from "vitest";
import { unzipSync } from "fflate";
import { pdfToHtml } from "./pdfToHtml.js";

vi.mock("pdfjs-dist/legacy/build/pdf.worker.mjs", () => ({}));
vi.mock("pdfjs-dist/legacy/build/pdf.mjs", () => ({
  getDocument: () => ({
    destroy: vi.fn(),
    promise: Promise.resolve({
      numPages: 3,
      getPage: async (n: number) => ({
        getViewport: () => ({ width: 1200, height: 1000 + n }),
        render: () => ({ promise: Promise.resolve() }),
        cleanup: vi.fn(),
      }),
    }),
  }),
}));

afterEach(() => vi.unstubAllGlobals());

function start(memory = 8) {
  const workers: Encoder[] = [];
  class Encoder {
    constructor() { workers.push(this); }
    terminate = vi.fn();
    postMessage = vi.fn();
    onmessage!: (event: { data: ArrayBuffer | string }) => void;
    finish(n: number) { this.onmessage({ data: new Uint8Array([n]).buffer }); }
  }
  vi.stubGlobal("Worker", Encoder);
  vi.stubGlobal("navigator", { hardwareConcurrency: 8, deviceMemory: memory });
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  vi.stubGlobal("__PDFJS_ASSETS__", "./");
  vi.stubGlobal("pdfjsWorker", undefined);
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => ({
        getImageData: (_x: number, _y: number, width: number, height: number) =>
          ({ width, height, data: new Uint8Array(4) }),
      }),
    }),
  });
  const ac = new AbortController();
  const progress = vi.fn();
  const result = pdfToHtml(new Uint8Array(), {
    format: "avif", zip: true, bookmarks: false, quality: 50, width: 1200,
  }, "test", "", ac.signal, progress);
  return { workers, ac, progress, result };
}

it("writes out-of-order AVIF results in page order and flushes the last unpaired page", async () => {
  const { workers, progress, result } = start();
  await vi.waitFor(() => expect(workers).toHaveLength(2));
  workers[1].finish(2);
  workers[0].finish(1);
  await vi.waitFor(() => expect(workers[0].postMessage).toHaveBeenCalledTimes(2));
  workers[0].finish(3);
  const files = unzipSync(new Uint8Array(await (await result).arrayBuffer()));
  expect([1, 2, 3].map(n => files[`images/${n}.avif`][0])).toEqual([1, 2, 3]);
  expect(progress.mock.calls).toEqual([[1, 3], [2, 3], [3, 3]]);
  for (const worker of workers) expect(worker.terminate).toHaveBeenCalledOnce();
});

it("cancels both pending encoders without publishing a partial batch", async () => {
  const { workers, ac, progress, result } = start();
  await vi.waitFor(() => expect(workers).toHaveLength(2));
  ac.abort();
  await expect(result).rejects.toMatchObject({ name: "AbortError" });
  expect(progress).not.toHaveBeenCalled();
  for (const worker of workers) expect(worker.terminate).toHaveBeenCalledOnce();
});

it("uses a single encoder on low-memory devices and cleans up on failure", async () => {
  const { workers, result } = start(2);
  await vi.waitFor(() => expect(workers).toHaveLength(1));
  workers[0].onmessage({ data: "encoding failed" });
  await expect(result).rejects.toThrow("encoding failed");
  expect(workers[0].terminate).toHaveBeenCalledOnce();
});
