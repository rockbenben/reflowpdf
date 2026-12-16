// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ColumnSplitEditor, DEFAULT_SPLIT_CONFIG } from "./ColumnSplitEditor.js";
import { PdfToMobile } from "./PdfToMobile.js";
import { en } from "./messages.js";

const { getTextContent } = vi.hoisted(() => ({ getTextContent: vi.fn() }));
vi.mock("pdfjs-dist/legacy/build/pdf.worker.mjs", () => ({}));
vi.mock("pdfjs-dist/legacy/build/pdf.mjs", () => ({
  Util: {
    transform: ([s]: number[], [a, b, c, d, x, y]: number[]) =>
      [s * a, -s * b, s * c, -s * d, x * s, (800 - y) * s],
  },
  getDocument: () => ({
    destroy: async () => {},
    promise: Promise.resolve({
      numPages: 2,
      getPage: async () => ({
        getViewport: () => ({ width: 1200, height: 1600, transform: [2, 0, 0, -2, 0, 1600] }),
        render: () => ({ promise: Promise.resolve() }),
        getTextContent,
      }),
    }),
  }),
}));

const twoColumns = {
  items: [20, 320, 20, 320].map((x, i) => ({
    str: "text", width: 250, height: 12, transform: [12, 0, 0, 12, x, 50 + i * 20],
  })),
};

beforeEach(() => {
  vi.stubGlobal("localStorage", undefined);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as CanvasRenderingContext2D);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  getTextContent.mockReset();
});

it("moves individual tiles, preserves coordinates on resize and returns to single columns", () => {
  const props = { file: null, messages: en, onChange: vi.fn() };
  const { rerender } = render(<ColumnSplitEditor {...props} value={DEFAULT_SPLIT_CONFIG} />);
  const update = () => rerender(<ColumnSplitEditor {...props} value={props.onChange.mock.lastCall![0]} />);
  const labels = () => Array.from(document.querySelectorAll(".rp-order-list button"), b => b.textContent);
  fireEvent.click(screen.getByText(en.splitPreset2x2));
  update();
  fireEvent.click(screen.getByText(en.splitCustom));
  update();
  expect(labels()).toEqual(["A1", "A2", "B1", "B2"]);
  fireEvent.keyDown(screen.getByRole("button", { name: "B1" }), { key: "ArrowLeft" });
  update();
  expect(labels()).toEqual(["A1", "B1", "A2", "B2"]);
  expect(props.onChange.mock.lastCall![0].tileOrder).toEqual([0, 1, 2, 3]);
  fireEvent.change(screen.getByLabelText(en.splitColumns), { target: { value: "3" } });
  update();
  expect(labels()).toEqual(["A1", "B1", "A2", "B2", "C1", "C2"]);
  fireEvent.click(screen.getByText(en.splitPreset3));
  update();
  expect(labels()).toEqual(["A", "B", "C"]);
  expect(props.onChange.mock.lastCall![0].tileOrder).toEqual([]);
});

it("keeps a custom reading order local to the odd-page layout", async () => {
  const file = Object.assign(new File([], "paper.pdf"), { arrayBuffer: async () => new ArrayBuffer(0) });
  const props = { file, messages: en, onChange: vi.fn() };
  const { rerender } = render(<ColumnSplitEditor {...props} value={DEFAULT_SPLIT_CONFIG} />);
  const update = () => rerender(<ColumnSplitEditor {...props} value={props.onChange.mock.lastCall![0]} />);
  await screen.findByText(en.splitAutoDetect);
  fireEvent.click(screen.getByRole("switch", { name: en.splitParity }));
  update();
  for (const name of [en.splitOdd, en.splitEven]) {
    expect(screen.queryByRole("button", { name })).toBeNull();
    expect(screen.getByRole("heading", { name })).toBeTruthy();
    expect(within(screen.getByRole("region", { name })).getByText(en.splitPreset3)).toBeTruthy();
  }
  expect(screen.getAllByText(en.splitCustom)).toHaveLength(2);
  fireEvent.click(screen.getAllByText(en.splitCustom)[0]);
  update();
  for (let i = 0; i < 2; i++) {
    fireEvent.keyDown(screen.getByText("C"), { key: "ArrowLeft" });
    update();
  }
  const next = props.onChange.mock.lastCall![0];
  expect(next.columnOrder).toEqual([]);
  expect(next.rules.map((r: { scope: string }) => r.scope)).toEqual(["odd", "even"]);
  expect(next.rules[0].layout.columnOrder).toEqual([2, 0, 1]);
  expect(document.querySelector(".rp-tile-badge")?.textContent).toContain("C");
  fireEvent.click(screen.getByText(en.splitNext));
  update();
  expect(props.onChange.mock.lastCall![0].rules[1].layout.columnOrder).toEqual([]);
  expect(screen.getByText("C")).toBeTruthy();
  expect(document.querySelector(".rp-tile-badge")?.textContent).toBe("1");
  fireEvent.click(within(screen.getByRole("region", { name: en.splitOdd })).getByText(en.splitPreset4));
  expect(props.onChange.mock.lastCall![0].rules[0].layout.columnOrder).toEqual([2, 0, 1, 3]);
});

it("shares one accessible sorting hint and keeps both grids independent", () => {
  const value = {
    ...DEFAULT_SPLIT_CONFIG,
    rules: (["odd", "even"] as const).map(scope => ({
      scope, layout: { ...DEFAULT_SPLIT_CONFIG, columnOrder: [2, 0, 1] },
    })),
  };
  const onChange = vi.fn();
  render(<ColumnSplitEditor value={value} file={null} messages={en} onChange={onChange} />);
  const hint = screen.getByText(en.splitMoveHint);
  for (const name of [en.splitOdd, en.splitEven]) {
    const panel = within(screen.getByRole("region", { name }));
    expect(panel.getByRole("button", { name: "C" }).getAttribute("aria-describedby")).toBe(hint.id);
  }
  fireEvent.click(within(screen.getByRole("region", { name: en.splitEven })).getByText(en.splitPreset2));
  expect(onChange.mock.lastCall![0].rules.map((r: typeof value.rules[number]) => r.layout.columnOrder))
    .toEqual([[2, 0, 1], [0, 1]]);
  fireEvent.click(screen.getByText(en.splitAdvanced));
  fireEvent.change(screen.getByLabelText(en.splitEven + " " + en.splitOverlap), { target: { value: "12" } });
  expect(onChange.mock.lastCall![0].rules.map((r: typeof value.rules[number]) => r.layout.overlapPt))
    .toEqual([0, 12]);
});

it.each(["page", "file", "cuts", "unchanged"])("checks detection freshness after %s", async (change) => {
  let resolve!: (content: unknown) => void;
  getTextContent.mockReturnValue(new Promise((done) => { resolve = done; }));
  const file = () => Object.assign(new File([], "paper.pdf"), { arrayBuffer: async () => new ArrayBuffer(0) });
  const onChange = vi.fn();
  const props = { file: file(), value: DEFAULT_SPLIT_CONFIG, messages: en, onChange };
  const { rerender } = render(<ColumnSplitEditor {...props} />);
  fireEvent.click(await screen.findByText(en.splitAutoDetect));
  await waitFor(() => expect(getTextContent).toHaveBeenCalledOnce());
  if (change === "page") fireEvent.click(screen.getByText(en.splitNext));
  if (change === "file") rerender(<ColumnSplitEditor {...props} file={file()} />);
  if (change === "cuts") rerender(<ColumnSplitEditor {...props}
    value={{ ...props.value, colCuts: [0, 0.2, 0.7, 1] }} />);
  await act(async () => resolve(twoColumns));
  expect(onChange).toHaveBeenCalledTimes(change === "unchanged" ? 1 : 0);
  if (change === "unchanged") {
    // UserUnit 2: include all text plus the detector's six viewport units of padding.
    const { colCuts, rowCuts } = onChange.mock.calls[0][0];
    expect(colCuts[2]).toBeCloseTo((570 * 2 + 6) / 1200, 5);
    expect(rowCuts[0]).toBeCloseTo(((800 - 110 - 12) * 2 - 6) / 1600, 5);
  }
});

it.each(["before", "during", "after"])("keeps cuts and downloaded PDF consistent when detection finishes %s export", async (timing) => {
  vi.stubGlobal("URL", { createObjectURL: () => "blob:result", revokeObjectURL: vi.fn() });
  const pdf = new TextEncoder().encode("%PDF-1");
  const file = Object.assign(new File([pdf], "paper.pdf", { type: "application/pdf" }), {
    arrayBuffer: async () => pdf.slice().buffer,
  });
  let detect!: (content: unknown) => void;
  getTextContent.mockReturnValue(new Promise((done) => { detect = done; }));
  const finishDetection = () => act(async () => detect(twoColumns));
  let finishExport!: (bytes: Uint8Array) => void;
  const convert = vi.fn().mockReturnValue(new Promise((done) => { finishExport = done; }));
  render(<PdfToMobile convert={convert} messages={en} />);
  fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } });
  fireEvent.click(screen.getByText(en.layoutSplit));
  fireEvent.click(await screen.findByText(en.splitAutoDetect));
  await waitFor(() => expect(getTextContent).toHaveBeenCalledOnce());
  if (timing === "before") await finishDetection();
  fireEvent.click(screen.getByTestId("convert-btn").querySelector("button")!);
  await waitFor(() => expect(convert).toHaveBeenCalledOnce());
  if (timing === "during") await finishDetection();
  await act(async () => finishExport(pdf));
  await screen.findByTestId("download-btn");
  if (timing === "after") await finishDetection();
  const options = convert.mock.calls[0][1];
  expect(options.signal.aborted).toBe(false);
  expect(options.split.columns).toBe(timing === "before" ? 2 : 3);
  const cuts = Array.from(document.querySelectorAll<HTMLElement>(".rp-cut-v"), (el) =>
    parseFloat(el.style.left) / 100,
  );
  expect(cuts).toEqual(options.split.colCuts.map((x: number) => expect.closeTo(x, 6)));
  expect(screen.getByTestId("download-btn")).toBeTruthy();
});

it("previews output pages in sequence and returns to the matching layout", async () => {
  const file = Object.assign(new File([], "paper.pdf"), { arrayBuffer: async () => new ArrayBuffer(0) });
  const value = {
    ...DEFAULT_SPLIT_CONFIG,
    rules: [{
      scope: "even" as const,
      layout: { ...DEFAULT_SPLIT_CONFIG, columns: 2, colCuts: [0, 0.4, 1] },
    }],
  };
  const onChange = vi.fn();
  render(<ColumnSplitEditor file={file} value={value} messages={en} onChange={onChange} />);
  fireEvent.click(await screen.findByText(en.splitPreview));
  expect(screen.getByText("1 / 5")).toBeTruthy();
  expect(screen.queryByRole("slider")).toBeNull();
  for (let i = 0; i < 3; i++) fireEvent.click(screen.getByText(en.splitNext));
  expect(screen.getByText("4 / 5")).toBeTruthy();
  expect(screen.getByText(en.splitSource + " 2")).toBeTruthy();
  fireEvent.click(screen.getByText(en.splitEdit));
  expect(screen.getByText("2 / 2")).toBeTruthy();
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText(en.splitPreset4));
  const next = onChange.mock.calls[0][0];
  expect(next.columns).toBe(3);
  expect(next.rules[0].layout.columns).toBe(4);
});

it("rejects overlapping or out-of-document ranges and accepts a distinct range", async () => {
  const file = Object.assign(new File([], "paper.pdf"), { arrayBuffer: async () => new ArrayBuffer(0) });
  const value = {
    ...DEFAULT_SPLIT_CONFIG,
    rules: [{ scope: "range" as const, pages: "1", layout: DEFAULT_SPLIT_CONFIG }],
  };
  const onChange = vi.fn();
  render(<ColumnSplitEditor file={file} value={value} messages={en} onChange={onChange} />);
  fireEvent.click(await screen.findByText(en.splitRange));
  const input = screen.getByLabelText(en.splitRange);
  for (const pages of ["1-2", "3", "2"]) {
    fireEvent.change(input, { target: { value: pages } });
    fireEvent.click(screen.getByText(en.splitAdd));
    if (pages !== "2") {
      expect(screen.getByRole("alert").textContent).toBe(en.splitRangeError);
      expect(onChange).not.toHaveBeenCalled();
    }
  }
  expect(onChange.mock.calls[0][0].rules[1]).toMatchObject({ scope: "range", pages: "2" });
});
