// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ColumnSplitEditor, DEFAULT_SPLIT_CONFIG } from "./ColumnSplitEditor.js";
import { en } from "./messages.js";

const { getTextContent } = vi.hoisted(() => ({ getTextContent: vi.fn() }));
vi.mock("pdfjs-dist/legacy/build/pdf.worker.mjs", () => ({}));
vi.mock("pdfjs-dist/legacy/build/pdf.mjs", () => ({
  Util: { transform: (_: number[], m: number[]) => m },
  getDocument: () => ({
    destroy: async () => {},
    promise: Promise.resolve({
      numPages: 2,
      getPage: async () => ({
        getViewport: () => ({ width: 600, height: 800 }),
        render: () => ({ promise: Promise.resolve() }),
        getTextContent,
      }),
    }),
  }),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  getTextContent.mockReset();
});

it.each(["page", "file", "cuts", "unchanged"])("checks detection freshness after %s", async (change) => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as CanvasRenderingContext2D);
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
  await act(async () => resolve({
    items: [20, 320, 20, 320].map((x, i) => ({
      str: "text", width: 250, height: 12, transform: [1, 0, 0, 1, x, 50 + i * 20],
    })),
  }));
  expect(onChange).toHaveBeenCalledTimes(change === "unchanged" ? 1 : 0);
});
