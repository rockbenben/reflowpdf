import { buildTileOrder, evenCuts, validOrder, type SplitLayout } from "../engine/columnSplit.js";
import type { HtmlOptions } from "../engine/pdfToHtml.js";
import type { ColumnSplitConfig } from "./ColumnSplitEditor.js";

const key = "reflowpdf.settings.v1";

export interface Preferences {
  toolTab: "auto" | "split" | "html";
  layout: "magnify" | "hybrid" | "preserve" | "reflow";
  device: "phone" | "tablet";
  columns: 1 | 2 | 4 | "auto";
  fontScale: number;
  trimMargins: boolean;
  html: HtmlOptions;
  splitConfig: ColumnSplitConfig;
}

// Copy only reusable choices. Page numbers and exact crop lines belong to one PDF.
function reusableLayout(value: Required<SplitLayout>): Required<SplitLayout> {
  const { columns, rows, overlapPt, rtl, columnOrder, tileOrder } = value;
  if (![columns, rows].every(n => Number.isInteger(n) && n >= 1 && n <= 12) ||
      !Number.isFinite(overlapPt) || overlapPt < 0 || overlapPt > 72) {
    throw new Error("Invalid grid");
  }
  return {
    columns, rows, overlapPt, rtl: rtl === true, oddLastColFirst: false,
    colCuts: evenCuts(columns), rowCuts: evenCuts(rows),
    columnOrder: validOrder(columnOrder, columns) ? columnOrder : [],
    tileOrder: validOrder(tileOrder, columns * rows) ? tileOrder : [],
  };
}

// Translate the old cover switch into a visible custom order, including multi-row and RTL grids.
function oddLayout(value: Required<SplitLayout>) {
  const clean = reusableLayout(value);
  if (!value.oddLastColFirst || clean.columns === 1) return clean;
  const order = buildTileOrder(clean.columns, clean.rows, { ...clean, oddLastColFirst: true }, 1);
  return clean.rows === 1 ? { ...clean, columnOrder: order } : { ...clean, tileOrder: order };
}

export function reusableSplit(config: ColumnSplitConfig): ColumnSplitConfig {
  const base = reusableLayout(config);
  if (config.oddLastColFirst && base.columns > 1 && !config.rules.some(rule => rule.scope !== "range")) {
    return {
      ...base, skipPages: "",
      rules: [{ scope: "odd", layout: oddLayout(config) }, { scope: "even", layout: base }],
    };
  }
  const pair = (config.inactiveParity ?? config.rules)
    .filter(rule => rule.scope === "odd" || rule.scope === "even")
    .map(({ scope, layout }) => ({ scope, layout: scope === "odd" ? oddLayout(layout) : reusableLayout(layout) }));
  if (pair.length && (pair.length !== 2 || pair[0].scope === pair[1].scope)) {
    throw new Error("Invalid page settings");
  }
  return {
    ...base, skipPages: "",
    rules: config.inactiveParity ? [] : pair,
    inactiveParity: config.inactiveParity ? pair : undefined,
  };
}

export function loadPreferences(): Preferences | undefined {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return;
    const { toolTab, layout, device, columns, fontScale, trimMargins, html, splitConfig }: Preferences = JSON.parse(raw);
    const { format, width, quality, zip, bookmarks } = html;
    if (!["auto", "split", "html"].includes(toolTab) ||
        !["magnify", "hybrid", "preserve", "reflow"].includes(layout) ||
        !["phone", "tablet"].includes(device) || ![1, 2, 4, "auto"].includes(columns) ||
        !Number.isFinite(fontScale) || fontScale < 0.6 || fontScale > 2 ||
        !["avif", "webp", "jpeg"].includes(format) ||
        !Number.isInteger(quality) || quality < 1 || quality > 100 ||
        !Number.isInteger(width) || width < 320 || width > 3200 ||
        ![trimMargins, zip, bookmarks].every(v => typeof v === "boolean")) return;
    return {
      toolTab, layout, device, columns, fontScale, trimMargins,
      html: { format, width, quality, zip, bookmarks },
      splitConfig: reusableSplit(splitConfig),
    };
  } catch {
    // Invalid settings or unavailable browser storage.
    return undefined;
  }
}

export function savePreferences(settings: Preferences) {
  try {
    const { format, width, quality, zip, bookmarks } = settings.html;
    const value = JSON.stringify({ ...settings, html: { format, width, quality, zip, bookmarks }, splitConfig: reusableSplit(settings.splitConfig) });
    if (window.localStorage.getItem(key) !== value) window.localStorage.setItem(key, value);
  } catch {
    // Restricted browsing and quota limits must not interrupt conversion.
  }
}
