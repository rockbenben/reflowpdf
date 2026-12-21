// @vitest-environment jsdom
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PdfToMobile from "./PdfToMobile.js";
import type { ConvertOptions } from "../engine/flags.js";
import { formatMessage, zh } from "./messages.js";

// The download is the product's deliverable, so its file name is asserted on.
// vi.mock is hoisted above the imports, so the mock handle has to be hoisted
// with it — otherwise the factory would close over a binding that is still in
// its temporal dead zone.
const { saveAs } = vi.hoisted(() => ({ saveAs: vi.fn() }));
vi.mock("file-saver", () => ({ saveAs }));
const { exportHtml } = vi.hoisted(() => ({ exportHtml: vi.fn() }));
vi.mock("../engine/pdfToHtml.js", () => ({ pdfToHtml: exportHtml }));

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
  });
});
afterEach(cleanup);

const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]); // "%PDF-1"

beforeAll(() => {
  // jsdom lacks these; stub them for antd Tabs' ResizeObserver and the blob/preview path.
  if (typeof globalThis.ResizeObserver === "undefined") {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  }
  vi.stubGlobal("URL", {
    ...URL,
    createObjectURL: vi.fn(() => "blob:mock"),
    revokeObjectURL: vi.fn(),
  });
  if (!File.prototype.arrayBuffer) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (File.prototype as any).arrayBuffer = function () {
      return Promise.resolve(PDF.buffer);
    };
  }
});

function pickFile(size = PDF.byteLength) {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  const file = new File([PDF], "doc.pdf", { type: "application/pdf" });
  Object.defineProperty(file, "size", { value: size });
  Object.defineProperty(file, "arrayBuffer", {
    // fresh copy per call so a transfer in one conversion can't detach the next
    value: () => Promise.resolve(PDF.slice().buffer),
  });
  fireEvent.change(input, { target: { files: [file] } });
  return file;
}

function pickBatch() {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  const candidates = ["one.pdf", "broken.pdf", "two.pdf"].map((name, i) => {
    const file = new File([PDF], name, { type: "application/pdf" });
    const content = i === 1 ? new Uint8Array([1, 2, 3]) : PDF;
    Object.defineProperty(file, "slice", { value: () => ({ arrayBuffer: async () => content.slice().buffer }) });
    Object.defineProperty(file, "arrayBuffer", { value: async () => content.slice().buffer });
    return file;
  });
  fireEvent.change(input, { target: { files: candidates } });
}

describe("PdfToMobile", () => {
  it("keeps the no-text fallback notice on the affected batch row only", async () => {
    const convert = vi.fn(async (_input: Uint8Array, _opts: ConvertOptions) => PDF)
      .mockImplementationOnce(async (_input, opts) => {
        opts.onNotice?.("noTextLayerFallback");
        return PDF;
      });
    render(<PdfToMobile convert={convert} />);
    pickBatch();
    fireEvent.click(screen.getByText(zh.layoutReflow));
    fireEvent.click(screen.getByTestId("convert-btn").querySelector("button")!);
    const output = await screen.findByRole("region", { name: zh.resultTitle });
    const row = within(output).getByText("one.pdf").closest("li")!;
    expect(screen.getByText(zh.noticeNoTextLayer).closest("li")).toBe(row);
    expect(within(row).getByRole("button")).toBeTruthy();
  });

  it.each(["auto", "split", "html"])("runs a mixed batch in %s and keeps both valid results", async mode => {
    const bytes = new Uint8Array([...PDF, 46, 55]);
    const convert = vi.fn().mockResolvedValue(bytes);
    exportHtml.mockReset().mockResolvedValue(new Blob(["html"]));
    render(<PdfToMobile convert={convert} />);
    pickBatch();
    if (mode !== "auto") fireEvent.click(screen.getByText(mode === "split" ? zh.layoutSplit : zh.tabHtml));
    expect(await screen.findByText(zh.batchHint)).toBeTruthy();
    fireEvent.click(screen.getByTestId("convert-btn").querySelector("button")!);
    const output = await screen.findByRole("region", { name: zh.resultTitle });
    expect(within(output).getByText(zh.errNotPdf)).toBeTruthy();
    expect(within(output).getByText("2/3")).toBeTruthy();
    const expectedLabel = mode === "auto"
      ? zh.download
      : mode === "split"
        ? zh.splitDownload
        : formatMessage(zh.htmlDownload, { format: "HTML" });
    const suffix = mode === "auto" ? "-mobile.pdf" : mode === "split" ? "-split.pdf" : ".html";
    expect(within(output).getAllByRole("button", { name: new RegExp(expectedLabel) })).toHaveLength(2);
    expect(within(output).getByRole("button", { name: `${expectedLabel} — one${suffix}` })).toBeTruthy();
    expect(within(output).getByRole("button", { name: `${expectedLabel} — two${suffix}` })).toBeTruthy();
    expect(mode === "html" ? exportHtml : convert).toHaveBeenCalledTimes(2);
    if (mode === "split") expect(convert.mock.calls[0][1]).toMatchObject({ layout: "split" });
  });

  it("removes individual files from the batch queue and returns to single-file mode", async () => {
    render(<PdfToMobile convert={vi.fn()} />);
    pickBatch();
    const summary = await screen.findByText(zh.batchHint);
    fireEvent.click(summary);
    fireEvent.click(screen.getByRole("button", { name: `${zh.removeFile} broken.pdf` }));
    expect(screen.getByTestId("active-file-bar").textContent).toContain("2 PDF");
    fireEvent.click(screen.getByRole("button", { name: `${zh.removeFile} one.pdf` }));
    expect(screen.getByTestId("active-file-bar").textContent).toContain("two.pdf");
    expect(screen.queryByText(zh.batchHint)).toBeNull();
  });

  it("disables HTML quality preset buttons while a batch is running", async () => {
    let finish!: (blob: Blob) => void;
    exportHtml.mockReset()
      .mockImplementationOnce(() => new Promise<Blob>(resolve => { finish = resolve; }))
      .mockResolvedValue(new Blob(["html"]));
    render(<PdfToMobile convert={vi.fn()} />);
    pickBatch();
    fireEvent.click(screen.getByText(zh.tabHtml));
    fireEvent.click(screen.getByTestId("convert-btn").querySelector("button")!);
    const presetBtn = await screen.findByRole("button", { name: zh.htmlSmall }) as HTMLButtonElement;
    await waitFor(() => expect(presetBtn.disabled).toBe(true));
    finish(new Blob(["html"]));
    await screen.findByRole("region", { name: zh.resultTitle });
    await waitFor(() => expect(presetBtn.disabled).toBe(false));
  });
  it.each(["mobile", "tablet", "split"])("reviews settings before exporting the generated %s PDF and keeps its download", async (mode) => {
    const bytes = new Uint8Array([...PDF, 46, 55, 10]);
    const convert = vi.fn().mockResolvedValue(bytes);
    exportHtml.mockReset().mockResolvedValue(new Blob(["html"]));
    render(<PdfToMobile convert={convert} />);
    pickFile();
    if (mode === "split") fireEvent.click(screen.getByText(zh.layoutSplit));
    if (mode === "tablet") {
      fireEvent.click(await screen.findByText(zh.deviceTablet));
    }
    fireEvent.click(screen.getByTestId("convert-btn").querySelector("button")!);
    const label = zh.htmlSettings;
    fireEvent.click(await screen.findByText(label));
    await screen.findByText(zh.htmlQuality);
    expect(exportHtml).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText(zh.htmlSharp));
    fireEvent.click(screen.getByText("WebP"));
    fireEvent.click(screen.getByTestId("convert-btn").querySelector("button")!);
    await screen.findByTestId("download-btn");
    expect(exportHtml).toHaveBeenCalledTimes(1);
    expect(exportHtml.mock.calls[0][0]).toEqual(bytes);
    expect(exportHtml.mock.calls[0][1]).toMatchObject({ format: "webp", quality: 65 });
    expect(exportHtml.mock.calls[0][2]).toBe(`doc-${mode}`);
    expect(screen.getByTestId("active-file-bar").textContent).toContain(`doc-${mode}.pdf`);
    expect(screen.getByText(new RegExp(`doc-${mode}\\.html`))).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: formatMessage(zh.htmlDownload, { format: "PDF" }) }));
    expect(saveAs).toHaveBeenLastCalledWith(expect.any(File), `doc-${mode}.pdf`);
    expect(convert).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText(zh.tabAuto));
    expect(screen.getByTestId("active-file-bar").textContent).toContain("doc.pdf");
    expect(screen.queryByTestId("download-btn")).toBeNull();
  });

  it("discards a late HTML result and retries with the generated PDF and new settings", async () => {
    const bytes = new Uint8Array([...PDF, 46, 55]);
    let finish!: (blob: Blob) => void;
    exportHtml.mockReset()
      .mockImplementationOnce(() => new Promise<Blob>((resolve) => { finish = resolve; }))
      .mockResolvedValue(new Blob(["zip"]));
    render(<PdfToMobile convert={vi.fn().mockResolvedValue(bytes)} />);
    pickFile();
    const run = screen.getByTestId("convert-btn").querySelector("button")!;
    fireEvent.click(run);
    fireEvent.click(await screen.findByText(zh.htmlSettings));
    fireEvent.click(run);
    await waitFor(() => expect(exportHtml).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText("ZIP"));
    expect(exportHtml.mock.calls[0][4].aborted).toBe(true);
    finish(new Blob(["stale"]));
    await screen.findByText(zh.settingsChangedBusy);
    expect(screen.queryByTestId("download-btn")).toBeNull();
    fireEvent.click(run);
    await screen.findByTestId("download-btn");
    expect(exportHtml.mock.calls[1][0]).toEqual(bytes);
    expect(exportHtml.mock.calls[1][1].zip).toBe(true);
    expect(screen.getByText(/doc-mobile\.zip/)).toBeTruthy();
  });

  it("validates a sample page range and passes it through only to this PDF export", async () => {
    exportHtml.mockReset().mockResolvedValue(new Blob(["html"]));
    render(<PdfToMobile />);
    pickFile();
    fireEvent.click(screen.getByText(zh.tabHtml));
    const range = screen.getByRole("textbox", { name: zh.htmlPageRange });
    const run = screen.getByTestId("convert-btn").querySelector("button")!;
    fireEvent.change(range, { target: { value: "20–10" } });
    expect(run.disabled).toBe(true);
    const errorNote = screen.getByRole("alert");
    expect(errorNote.textContent).toContain(zh.htmlRangeError);
    expect(screen.queryByText(`${zh.htmlPages} 11`)).toBeNull();
    fireEvent.change(range, { target: { value: "10–20" } });
    expect(run.disabled).toBe(false);
    expect(screen.getByText(`${zh.htmlPages} 11`)).toBeTruthy();
    fireEvent.click(run);
    await screen.findByTestId("download-btn");
    expect(exportHtml.mock.calls[0][1]).toMatchObject({ pageRange: "10–20" });
    expect(window.localStorage.getItem("reflowpdf.settings.v1")).not.toContain("10–20");

    // Export-time out-of-bounds error marks the input aria-invalid without duplicating hint text.
    const { HtmlPageRangeError } = await import("../engine/htmlPageRange.js");
    exportHtml.mockReset().mockRejectedValueOnce(new HtmlPageRangeError());
    fireEvent.click(run);
    await waitFor(() => expect(range.getAttribute("aria-invalid")).toBe("true"));
    expect(screen.getByRole("alert").textContent).toContain(zh.htmlRangeError);
    expect(document.getElementById(range.getAttribute("aria-describedby")!)!.textContent).toBe(zh.htmlRangeHint);

    fireEvent.change(range, { target: { value: "" } });
    expect(screen.queryByText(`${zh.htmlPages} 11`)).toBeNull();
  });

  it("exports HTML with defaults, then replaces its preview with a ZIP download", async () => {
    const convert = vi.fn();
    exportHtml.mockReset().mockResolvedValue(new Blob(["html"]));
    render(<PdfToMobile convert={convert} />);
    pickFile();
    fireEvent.click(screen.getByText(zh.tabHtml));
    const run = screen.getByTestId("convert-btn").querySelector("button")!;
    fireEvent.click(run);
    await screen.findByTestId("download-btn");
    expect(exportHtml.mock.calls[0][1]).toEqual({
      format: "avif", width: 1200, quality: 50, bookmarks: true, zip: false,
    });
    expect(document.querySelector("iframe")?.getAttribute("sandbox")).toBe("allow-same-origin");
    expect(screen.getByText(/doc\.html/)).toBeTruthy();
    fireEvent.click(screen.getByText("ZIP"));
    expect(screen.queryByTestId("download-btn")).toBeNull();
    fireEvent.click(screen.getByText("WebP"));
    fireEvent.change(screen.getByRole("spinbutton", { name: zh.htmlQuality }), { target: { value: "72" } });
    fireEvent.change(screen.getByRole("spinbutton", { name: zh.htmlWidth }), { target: { value: "1050" } });
    fireEvent.click(screen.getByRole("switch", { name: zh.htmlBookmarks }));
    fireEvent.click(run);
    const download = await screen.findByTestId("download-btn");
    expect(exportHtml.mock.calls[1][1]).toMatchObject({ format: "webp", bookmarks: false, zip: true, quality: 72, width: 1050 });
    expect(document.querySelector("iframe")).toBeNull();
    fireEvent.click(download.querySelector("button")!);
    expect(saveAs).toHaveBeenLastCalledWith("blob:mock", "doc.zip");
    expect(convert).not.toHaveBeenCalled();
  });

  it.each([[3, "-50.0%"], [9, "+50.0%"]])("compares a %i byte HTML file with the input PDF", async (size, delta) => {
    exportHtml.mockReset().mockImplementation(async (...args) => {
      const progress = args[5];
      progress(2, 2);
      return new Blob([new Uint8Array(size)]);
    });
    render(<PdfToMobile convert={vi.fn()} />);
    pickFile();
    fireEvent.click(screen.getByText(zh.tabHtml));
    fireEvent.click(screen.getByText(zh.htmlSmall));
    fireEvent.click(screen.getByTestId("convert-btn").querySelector("button")!);
    await screen.findByTestId("download-btn");
    expect(exportHtml.mock.calls[0][1].quality).toBe(40);
    fireEvent.click(screen.getByText(zh.htmlSmall));
    expect(screen.getByText(zh.htmlPages + " 2", { exact: false }).textContent).toContain(delta);
  });

  it("shows a single switch and restores the former cover setting as an odd-page order", async () => {
    const convert = vi.fn().mockResolvedValue(PDF);
    render(<PdfToMobile convert={convert} />);
    fireEvent.click(screen.getByText(zh.layoutSplit));
    expect(screen.getAllByRole("switch")).toHaveLength(1);
    cleanup();
    const key = "reflowpdf.settings.v1";
    const saved = JSON.parse(localStorage.getItem(key)!);
    saved.splitConfig.oddLastColFirst = true;
    localStorage.setItem(key, JSON.stringify(saved));
    render(<PdfToMobile convert={convert} />);
    expect(screen.getByRole("switch", { name: zh.splitParity }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText("C → A → B")).toBeTruthy();
    pickFile();
    fireEvent.click(screen.getByTestId("convert-btn").querySelector("button")!);
    await screen.findByTestId("download-btn");
    expect(convert.mock.calls[0][1].split).toMatchObject({
      oddLastColFirst: false,
      rules: [
        { scope: "odd", layout: { columnOrder: [2, 0, 1] } },
        { scope: "even", layout: { columnOrder: [] } },
      ],
    });
    fireEvent.click(screen.getByRole("switch", { name: zh.splitParity }));
    expect(screen.queryByTestId("download-btn")).toBeNull();
  });

  it("remembers independent page orders before upload and after turning them off and back on", async () => {
    const convert = vi.fn().mockResolvedValue(PDF);
    const show = () => render(<PdfToMobile convert={convert} />);
    const toggle = () => screen.getByRole("switch", { name: zh.splitParity });
    show();
    fireEvent.click(screen.getByText(zh.layoutSplit));
    fireEvent.click(toggle());
    expect(screen.getAllByText(zh.splitCustom)).toHaveLength(2);
    fireEvent.click(screen.getAllByText(zh.splitCustom)[0]);
    for (let i = 0; i < 2; i++) fireEvent.keyDown(screen.getByRole("button", { name: "C" }), { key: "ArrowLeft" });
    const even = within(screen.getByRole("region", { name: zh.splitEven }));
    fireEvent.click(even.getByText(zh.splitRtl));
    fireEvent.click(even.getByText(zh.splitPreset2));
    fireEvent.click(toggle());
    expect(screen.queryByText(zh.splitEven)).toBeNull();
    cleanup();
    show();
    expect(toggle().getAttribute("aria-checked")).toBe("false");
    fireEvent.click(toggle());
    expect(screen.getByText("C → A → B")).toBeTruthy();
    cleanup();
    show();
    expect(toggle().getAttribute("aria-checked")).toBe("true");
    pickFile();
    fireEvent.click(screen.getByTestId("convert-btn").querySelector("button")!);
    await screen.findByTestId("download-btn");
    expect(convert.mock.calls[0][1].split.rules).toMatchObject([
      { scope: "odd", layout: { columnOrder: [2, 0, 1] } },
      { scope: "even", layout: { columns: 2, columnOrder: [], rtl: true } },
    ]);
  });

  it("remembers HTML options and automatic layout preferences without saving file details", async () => {
    const show = () => render(<PdfToMobile convert={vi.fn()} />);
    show();
    pickFile();
    fireEvent.click(screen.getByText(zh.deviceTablet));
    fireEvent.click(screen.getByText(zh.layoutReflow));
    fireEvent.click(screen.getByText(zh.tabHtml));
    fireEvent.click(screen.getByText("WebP"));
    fireEvent.click(screen.getByText(zh.htmlSharp));
    fireEvent.click(screen.getByText("ZIP"));
    cleanup();
    show();
    expect(screen.queryByTestId("active-file-bar")).toBeNull();
    expect(screen.getByText(zh.htmlSharp).getAttribute("aria-pressed")).toBe("true");
    for (const label of ["ZIP", "WebP"]) {
      expect(screen.getByText(label).closest("label")?.querySelector("input")?.checked).toBe(true);
    }
    fireEvent.click(screen.getByText(zh.tabAuto));
    expect(screen.getByRole("switch", { name: zh.trimMargins })).toBeTruthy();
    expect(screen.getByText(zh.deviceTablet).closest("label")?.querySelector("input")?.checked).toBe(true);
  });

  it("renders the title, dragger and a disabled convert button initially", () => {
    render(<PdfToMobile convert={vi.fn()} />);
    expect(screen.getByText(zh.title)).toBeTruthy();
    expect(screen.getByText(zh.dragHint)).toBeTruthy();
    expect(screen.getByText(zh.choosePdf)).toBeTruthy();
    expect(screen.getByTestId("convert-btn").hidden).toBe(true);
    const btn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });

  it("converts a selected file and shows a download button", async () => {
    const convert = vi.fn().mockResolvedValue(PDF);
    render(<PdfToMobile convert={convert} />);

    pickFile();
    const btn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    await waitFor(() => expect(btn.disabled).toBe(false));
    fireEvent.click(btn);

    await waitFor(() => expect(convert).toHaveBeenCalledTimes(1));
    const [bytes, opts] = convert.mock.calls[0];
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(opts).toMatchObject({ device: "phone", columns: 2, trimMargins: true });

    await screen.findByText(zh.resultTitle);
    expect(screen.getByTestId("download-btn")).toBeTruthy();
  });

  it("revokes the previous blob URL when converting again (no leak)", async () => {
    let n = 0;
    (URL.createObjectURL as ReturnType<typeof vi.fn>).mockImplementation(
      () => `blob:mock-${++n}`,
    );
    const revoke = URL.revokeObjectURL as ReturnType<typeof vi.fn>;
    revoke.mockClear();

    const convert = vi.fn().mockResolvedValue(PDF);
    render(<PdfToMobile convert={convert} />);

    pickFile();
    const btn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    await waitFor(() => expect(btn.disabled).toBe(false));

    // Re-query each time and wait until the button is idle (not loading) before
    // clicking — antd swallows clicks while a button is in its loading state, so
    // clicking too early silently drops the conversion.
    const clickConvertWhenIdle = async () => {
      const btn = () =>
        screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
      await waitFor(() => {
        expect(btn().disabled).toBe(false);
        expect(btn().className).not.toContain("ant-btn-loading");
      });
      fireEvent.click(btn());
    };

    // First conversion → blob:mock-1
    await clickConvertWhenIdle();
    await screen.findByText(zh.resultTitle);

    // Second conversion (e.g. user tweaked a layout option, hit Convert again).
    await clickConvertWhenIdle();
    await waitFor(() => expect(convert).toHaveBeenCalledTimes(2));
    await screen.findByText(zh.resultTitle);

    // The first object URL must have been revoked; otherwise it leaks.
    expect(revoke).toHaveBeenCalledWith("blob:mock-1");
  });

  it("shows an error alert when conversion fails", async () => {
    const convert = vi.fn().mockRejectedValue(new Error("kaboom"));
    render(<PdfToMobile convert={convert} />);
    pickFile();
    const btn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    await waitFor(() => expect(btn.disabled).toBe(false));
    fireEvent.click(btn);
    await screen.findByText(zh.errGeneric);
  });

  it("passes layout=hybrid to convert when the hybrid mode is selected", async () => {
    const convert = vi.fn(async () => new Uint8Array([37, 80, 68, 70])); // %PDF
    const user = userEvent.setup();
    render(<PdfToMobile convert={convert} />);
    // select the file
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, new File([PDF], "a.pdf", { type: "application/pdf" }));
    await user.click(screen.getByText(zh.layoutHybrid));
    await user.click(screen.getByTestId("convert-btn").querySelector("button")!);
    expect(convert).toHaveBeenCalledWith(expect.any(Uint8Array), expect.objectContaining({ layout: "hybrid" }));
  });

  it("shows no-text-layer notice banner when convert calls onNotice", async () => {
    const convert = vi.fn(async (_input, opts) => {
      opts.onNotice?.("noTextLayerFallback");
      return new Uint8Array([37, 80, 68, 70]); // %PDF
    });
    const user = userEvent.setup();
    render(<PdfToMobile convert={convert} />);
    // select the file
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, new File([PDF], "a.pdf", { type: "application/pdf" }));
    await user.click(screen.getByTestId("convert-btn").querySelector("button")!);

    // Assert the notice banner appears
    expect(await screen.findByText(zh.noticeNoTextLayer)).toBeTruthy();
  });

  /**
   * A convert stub that pauses at each step, so a state is still on screen when
   * it gets asserted (a plain async stub runs to completion between polling
   * ticks). `step()` resolves once the test calls release().
   */
  function gatedConvert(...steps: Array<(opts: ConvertOptions) => void>) {
    let release = () => {};
    const wait = () => new Promise<void>((r) => (release = r));
    const convert = vi.fn(async (_input: Uint8Array, opts: ConvertOptions) => {
      for (const step of steps) {
        step(opts);
        await wait();
      }
      return new Uint8Array([37, 80, 68, 70]); // %PDF
    });
    return { convert, release: () => release() };
  }

  it("displays decimal KB and MB for the PDF, exported HTML and download", async () => {
    exportHtml.mockReset().mockResolvedValue(new Blob([new Uint8Array(512_000)]));
    render(<PdfToMobile convert={vi.fn()} />);
    pickFile(1_000_000);
    expect(screen.getByTestId("active-file-bar").textContent).toContain("1.0 MB");
    fireEvent.click(screen.getByText(zh.tabHtml));
    fireEvent.click(screen.getByTestId("convert-btn").querySelector("button")!);
    expect((await screen.findByTestId("download-btn")).textContent).toContain("512 KB");
    expect(screen.getByText(/PDF 1.0 MB → HTML 512 KB/).textContent).toContain("-48.8%");
  });

  it("counts engine bytes while they arrive, before any page progress", async () => {
    const MiB = 1024 * 1024;
    const { convert, release } = gatedConvert(
      (opts) => opts.onEngineProgress?.({ loaded: 5 * MiB, total: 26 * MiB, source: "network" }),
      // A gzip transfer reports decoded bytes past the compressed length.
      (opts) => opts.onEngineProgress?.({ loaded: 27 * MiB, total: 26 * MiB, source: "network" }),
      (opts) => opts.onProgress?.({ page: 1, total: 4 }),
    );
    render(<PdfToMobile convert={convert} />);
    pickFile();
    const btn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    await waitFor(() => expect(btn.disabled).toBe(false));
    fireEvent.click(btn);

    const status = () => screen.getByTestId("status-line").textContent ?? "";
    await waitFor(() => expect(status()).toBe(`${zh.loadingEngine} 5.2 MB / 27.3 MB`));
    // No page bar yet — a 0% bar next to a byte counter reads as stuck.
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(btn.closest("[hidden]")).not.toBeNull();
    expect(screen.getByTestId("cancel-btn").closest("[hidden]")).toBeNull();
    release();
    await waitFor(() => expect(status()).toBe(`${zh.loadingEngine} 28.3 MB`));
    release();
    await waitFor(() => expect(status()).toBe(zh.converting + " · " + zh.htmlPages + " 1/4"));
    const pageBar = screen.getByRole("progressbar", { name: zh.htmlPages }) as HTMLProgressElement;
    expect(pageBar.value).toBe(1);
    expect(pageBar.max).toBe(4);
    expect(pageBar.closest(".rp-run-slot")).toBe(btn.closest(".rp-run-slot"));
    release();
    await screen.findByText(zh.resultTitle);
  });

  it("says the engine came from local cache instead of showing a download", async () => {
    const MiB = 1024 * 1024;
    const { convert } = gatedConvert((opts) =>
      opts.onEngineProgress?.({ loaded: 37 * MiB, total: 37 * MiB, source: "cache" }),
    );
    render(<PdfToMobile convert={convert} />);
    pickFile();
    const btn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    await waitFor(() => expect(btn.disabled).toBe(false));
    fireEvent.click(btn);

    await screen.findByText(zh.engineReadyFromCache);
    expect(screen.queryByText(/MB/)).toBeNull();
  });

  it("cancels a running conversion and returns to idle", async () => {
    const convert = vi.fn(
      (_input, opts) =>
        new Promise<Uint8Array>((_resolve, reject) => {
          opts.signal.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          );
        }),
    );
    render(<PdfToMobile convert={convert} />);
    pickFile();
    const btn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    await waitFor(() => expect(btn.disabled).toBe(false));
    fireEvent.click(btn);

    await screen.findByTestId("cancel-btn");
    expect(screen.getByTestId("status-line").textContent).toBe(zh.preparingConversion);
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(btn.closest("[hidden]")).not.toBeNull();
    fireEvent.click(screen.getByTestId("cancel-btn").querySelector("button")!);

    expect(await screen.findByText(zh.cancelled)).toBeTruthy();
    expect(screen.queryByTestId("status-line")).toBeNull();
    expect(screen.queryByTestId("cancel-btn")).toBeNull();
  });

  it("refuses a file that is not a PDF instead of handing it to the engine", async () => {
    const convert = vi.fn().mockResolvedValue(PDF);
    render(<PdfToMobile convert={convert} />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File([new TextEncoder().encode("not a pdf")], "notes.txt")] },
    });

    const btn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    await waitFor(() => expect(btn.disabled).toBe(false));
    fireEvent.click(btn);

    expect(await screen.findByText(zh.errNotPdf)).toBeTruthy();
    // The engine must never see it: k2pdfopt retries an unreadable document
    // for ever, which is what left the UI spinning.
    expect(convert).not.toHaveBeenCalled();
  });

  it("drops a finished result when the layout mode changes, so the download cannot be stale", async () => {
    const convert = vi.fn().mockResolvedValue(PDF);
    const user = userEvent.setup();
    render(<PdfToMobile convert={convert} />);
    pickFile();
    const btn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    await waitFor(() => expect(btn.disabled).toBe(false));
    fireEvent.click(btn);
    await screen.findByText(zh.resultTitle);
    expect(screen.getByTestId("download-btn")).toBeTruthy();

    await user.click(screen.getByText(zh.layoutReflow));

    // The result belonged to the previous mode: it goes away, and the user is
    // told to convert again instead of downloading the wrong file.
    expect(screen.queryByText(zh.resultTitle)).toBeNull();
    expect(screen.queryByTestId("download-btn")).toBeNull();
    expect(await screen.findByText(zh.settingsChanged)).toBeTruthy();
  });

  it("replaces a failure message with a 'convert again' note instead of dropping it silently", async () => {
    const convert = vi.fn().mockRejectedValue(new Error("boom"));
    const user = userEvent.setup();
    render(<PdfToMobile convert={convert} />);
    pickFile();
    const btn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    await waitFor(() => expect(btn.disabled).toBe(false));
    fireEvent.click(btn);
    await screen.findByText(zh.errGeneric);

    // the user reacts to the failure by changing a setting
    await user.click(screen.getByText(zh.layoutReflow));

    // the stale failure text is gone, but the user is told what to do next
    expect(screen.queryByText(zh.errGeneric)).toBeNull();
    expect(await screen.findByText(zh.settingsChanged)).toBeTruthy();
  });

  it("shows reflow controls only when relevant and preserves them across tabs", async () => {
    const convert = vi.fn().mockResolvedValue(PDF);
    render(<PdfToMobile convert={convert} />);
    pickFile();
    expect(screen.queryByRole("switch", { name: zh.trimMargins })).toBeNull();
    fireEvent.click(screen.getByText(zh.layoutReflow));
    expect((screen.getByRole("radio", { name: "2" }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: "4" }));
    fireEvent.click(screen.getByRole("switch", { name: zh.trimMargins }));
    fireEvent.click(screen.getByText(zh.tabHtml));
    fireEvent.click(screen.getByText(zh.tabAuto));
    expect(screen.getByRole("switch", { name: zh.trimMargins }).getAttribute("aria-checked")).toBe("false");
    fireEvent.click(screen.getByTestId("convert-btn").querySelector("button")!);
    await screen.findByTestId("download-btn");
    expect(convert).toHaveBeenCalledWith(expect.any(Uint8Array), expect.objectContaining({
      layout: "reflow", columns: 4, trimMargins: false,
    }));
  });

  it("names the output after the target device, so a tablet run is not called a phone PDF", async () => {
    const convert = vi.fn().mockResolvedValue(PDF);
    const user = userEvent.setup();
    render(<PdfToMobile convert={convert} />);
    pickFile();

    // default target: the phone wording
    expect(screen.getByTestId("convert-btn").textContent).toContain(zh.convert);

    // switch the target device to tablet
    await user.click(screen.getByText(zh.deviceTablet));
    expect(screen.getByTestId("convert-btn").textContent).toContain(zh.convertTablet);

    const btn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    await waitFor(() => expect(btn.disabled).toBe(false));
    fireEvent.click(btn);
    await screen.findByText(zh.resultTitle);

    const download = screen.getByTestId("download-btn").textContent ?? "";
    expect(download).toContain(zh.downloadTablet);
    expect(download).not.toContain(zh.download);
    // the file name follows the device too
    expect(convert).toHaveBeenCalledWith(expect.any(Uint8Array), expect.objectContaining({ device: "tablet" }));
    fireEvent.click(screen.getByTestId("download-btn").querySelector("button")!);
    expect(saveAs).toHaveBeenCalledWith(expect.anything(), "doc-tablet.pdf");
  });

  it("keeps the phone file name for the default target", async () => {
    const convert = vi.fn().mockResolvedValue(PDF);
    render(<PdfToMobile convert={convert} />);
    pickFile();
    const btn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    await waitFor(() => expect(btn.disabled).toBe(false));
    fireEvent.click(btn);
    await screen.findByText(zh.resultTitle);
    fireEvent.click(screen.getByTestId("download-btn").querySelector("button")!);
    expect(saveAs).toHaveBeenCalledWith(expect.anything(), "doc-mobile.pdf");
  });

  it("blames the network, not the file, when the engine cannot be loaded", async () => {
    const convert = vi.fn().mockRejectedValue(new Error("engine load failed: HTTP 404"));
    render(<PdfToMobile convert={convert} />);
    pickFile();
    const btn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    await waitFor(() => expect(btn.disabled).toBe(false));
    fireEvent.click(btn);

    expect(await screen.findByText(zh.errEngine)).toBeTruthy();
  });

  it("shows column-split controls, forwards split options, and names download -split.pdf", async () => {
    const convert = vi.fn().mockResolvedValue(PDF);
    const user = userEvent.setup();
    render(<PdfToMobile convert={convert} />);
    pickFile();

    await user.click(screen.getByText(zh.layoutSplit));
    expect(screen.getByTestId("split-editor")).toBeTruthy();
    expect(screen.queryByText(zh.deviceTablet)).toBeNull();

    // Expand advanced split options and verify custom order is passed to the engine
    await user.click(screen.getByText(zh.splitAdvanced));
    for (const [label, hint] of [
      [zh.splitOverlap, zh.splitOverlapHint],
      [zh.splitSkipPages, zh.splitSkipHint],
    ]) {
      expect(screen.getByLabelText(label).getAttribute("aria-describedby")).toBe(screen.getByText(hint).id);
    }
    await user.click(screen.getByText(zh.splitRtl));
    await user.click(screen.getByText(zh.splitCustom));
    await user.click(screen.getByRole("button", { name: "A" }));
    await user.click(screen.getByRole("button", { name: "C" }));
    const convertBtn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    await waitFor(() => expect(convertBtn.disabled).toBe(false));
    fireEvent.click(convertBtn);

    await waitFor(() => expect(convert).toHaveBeenCalledTimes(1));
    expect(convert).toHaveBeenCalledWith(
      expect.any(Uint8Array),
      expect.objectContaining({
        layout: "split",
        split: expect.objectContaining({
          columns: 3,
          rows: 1,
          columnOrder: [0, 2, 1],
        }),
      }),
    );

    await screen.findByText(zh.resultTitle);
    const dlBtn = screen.getByTestId("download-btn").querySelector("button")!;
    expect(dlBtn.textContent).toContain(zh.splitDownload);
    fireEvent.click(dlBtn);
    expect(saveAs).toHaveBeenCalledWith(expect.anything(), "doc-split.pdf");

    // Switching back to the Auto tab drops the stale split result and restores the 4-mode picker
    await user.click(screen.getByText(zh.tabAuto));
    expect(screen.queryByTestId("download-btn")).toBeNull();
    expect(screen.getByText(zh.layoutMagnify)).toBeTruthy();
    expect(await screen.findByText(zh.settingsChanged)).toBeTruthy();
  });

  it("prevents conversion and shows validation error when skipPages is invalid", async () => {
    const convert = vi.fn().mockResolvedValue(PDF);
    const user = userEvent.setup();
    render(<PdfToMobile convert={convert} />);
    pickFile();

    await user.click(screen.getByText(zh.layoutSplit));
    await user.click(screen.getByText(zh.splitAdvanced));
    const skipInput = screen.getByLabelText(zh.splitSkipPages);
    await user.type(skipInput, "9-3");

    expect(await screen.findByTestId("split-skip-error")).toBeTruthy();
    const convertBtn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    expect(convertBtn.disabled).toBe(true);
    fireEvent.click(convertBtn);
    expect(convert).not.toHaveBeenCalled();
  });

  it("shows a compact active file bar after picking a file and resets to the dropzone on remove", async () => {
    const user = userEvent.setup();
    render(<PdfToMobile convert={vi.fn()} />);

    expect(screen.getByText(zh.dragHint)).toBeTruthy();
    expect(screen.queryByTestId("active-file-bar")).toBeNull();

    pickFile();

    const bar = await screen.findByTestId("active-file-bar");
    expect(bar.textContent).toContain("doc.pdf");
    expect(screen.queryByText(zh.dragHint)).toBeNull();

    await user.click(screen.getByText(zh.removeFile));
    expect(await screen.findByText(zh.dragHint)).toBeTruthy();
    expect(screen.queryByTestId("active-file-bar")).toBeNull();
  });

  it("applies column-split quick presets (2 cols, 4 cols, 2x2) and forwards them to convert", async () => {
    const convert = vi.fn().mockResolvedValue(PDF);
    const user = userEvent.setup();
    render(<PdfToMobile convert={convert} />);
    pickFile();

    await user.click(screen.getByText(zh.layoutSplit));

    await user.click(screen.getByText(zh.splitPreset2));
    expect((screen.getByLabelText(zh.splitColumns) as HTMLInputElement).value).toBe("2");
    expect((screen.getByLabelText(zh.splitRows) as HTMLInputElement).value).toBe("1");

    await user.click(screen.getByText(zh.splitPreset4));
    expect((screen.getByLabelText(zh.splitColumns) as HTMLInputElement).value).toBe("4");
    expect((screen.getByLabelText(zh.splitRows) as HTMLInputElement).value).toBe("1");

    await user.click(screen.getByText(zh.splitPreset2x2));
    expect((screen.getByLabelText(zh.splitColumns) as HTMLInputElement).value).toBe("2");
    expect((screen.getByLabelText(zh.splitRows) as HTMLInputElement).value).toBe("2");

    const convertBtn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    await waitFor(() => expect(convertBtn.disabled).toBe(false));
    fireEvent.click(convertBtn);

    await waitFor(() => expect(convert).toHaveBeenCalledTimes(1));
    expect(convert).toHaveBeenCalledWith(
      expect.any(Uint8Array),
      expect.objectContaining({
        layout: "split",
        split: expect.objectContaining({ columns: 2, rows: 2 }),
      }),
    );
  });

  it("shows an open-in-tab link alongside the download button when done", async () => {
    const convert = vi.fn().mockResolvedValue(PDF);
    render(<PdfToMobile convert={convert} />);
    pickFile();

    const btn = screen.getByTestId("convert-btn").querySelector("button") as HTMLButtonElement;
    await waitFor(() => expect(btn.disabled).toBe(false));
    fireEvent.click(btn);

    await screen.findByText(zh.resultTitle);
    expect(screen.getByTestId("download-btn")).toBeTruthy();
    const openLink = screen.getByText(zh.openPreview).closest("a") as HTMLAnchorElement;
    expect(openLink).toBeTruthy();
    expect(openLink.getAttribute("href")).toMatch(/^blob:mock/);
    expect(openLink.getAttribute("target")).toBe("_blank");
  });
});
