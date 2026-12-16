// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { DEFAULT_SPLIT_CONFIG } from "./ColumnSplitEditor.js";
import { defaultHtml } from "./HtmlSettings.js";
import { loadPreferences, reusableSplit, savePreferences, type Preferences } from "./preferences.js";

const settings: Preferences = {
  toolTab: "split", layout: "magnify", device: "phone", columns: "auto",
  fontScale: 1, trimMargins: true, html: defaultHtml, splitConfig: DEFAULT_SPLIT_CONFIG,
};

afterEach(() => vi.unstubAllGlobals());

it("resets document-specific cuts and page numbers but keeps each reading order", () => {
  const layout = { ...DEFAULT_SPLIT_CONFIG, colCuts: [0.1, 0.2, 0.7, 0.9], columnOrder: [2, 0, 1] };
  const clean = reusableSplit({
    ...layout, skipPages: "1-4",
    rules: [
      { scope: "odd", layout }, { scope: "even", layout: DEFAULT_SPLIT_CONFIG },
      { scope: "range", pages: "8", layout },
    ],
  });
  expect(clean.skipPages).toBe("");
  expect(clean.colCuts).toEqual(DEFAULT_SPLIT_CONFIG.colCuts);
  expect(clean.rules).toHaveLength(2);
  expect(clean.rules[0].layout).toMatchObject({ colCuts: clean.colCuts, columnOrder: [2, 0, 1] });
  expect(clean.rules[1].layout.columnOrder).toEqual([]);
});

it("converts a legacy RTL cover order once and preserves its multi-row tile sequence", () => {
  const clean = reusableSplit({ ...DEFAULT_SPLIT_CONFIG, rows: 2, rtl: true, oddLastColFirst: true });
  expect(clean.rules[0].layout.tileOrder).toEqual([0, 3, 2, 5, 1, 4]);
  expect(clean.rules[1].layout).toMatchObject({ rtl: true, tileOrder: [], oddLastColFirst: false });
  expect(reusableSplit(clean)).toEqual(clean);
});

it("falls back safely when browser storage is blocked or malformed", () => {
  const blocked = () => { throw new Error("storage disabled"); };
  vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
  expect(loadPreferences()).toBeUndefined();
  expect(() => savePreferences(settings)).not.toThrow();
  for (const raw of ["{", JSON.stringify({ ...settings, splitConfig: { ...settings.splitConfig, columns: 999 } })]) {
    vi.stubGlobal("localStorage", { getItem: () => raw });
    expect(loadPreferences()).toBeUndefined();
  }
});
