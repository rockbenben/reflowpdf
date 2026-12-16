/**
 * Maps the high-level ConvertOptions to k2pdfopt CLI arguments.
 *
 * This module is pure (no I/O), so it is unit-tested in isolation and shared by
 * both the Node runner and the browser Web Worker.
 */

import type { Band } from "./segment.js";
import type { EngineSource } from "./protocol.js";
import type { ColumnSplitOptions } from "./columnSplit.js";

export interface DeviceProfile {
  /** device screen width in pixels (k2pdfopt -w) */
  width: number;
  /** device screen height in pixels (k2pdfopt -h) */
  height: number;
  /** output DPI (k2pdfopt -dpi); omitted if undefined */
  dpi?: number;
}

export interface ConvertOptions {
  /** target device; named preset or explicit profile. Default: "phone". */
  device?: "phone" | "tablet" | DeviceProfile;
  /**
   * Layout strategy:
   * - "magnify" (default): keep colors + native vector layout, but auto-detect
   *   columns/regions and put each on its own page magnified to the phone width,
   *   so text gets bigger. Single-column pages gracefully stay fit-width. Best
   *   all-round for business docs (preserve look AND larger text).
   * - "preserve": each source page → one page, scaled to fit the phone width,
   *   native vector + color. Most faithful, but text is as small as fit-width.
   * - "reflow": re-flow text into a single large column. Biggest text, but
   *   rasterizes and breaks multi-column / boxed layouts apart. Plain prose only.
   * - "hybrid": per-page split — multi-column bands magnified (vector), full-width bands reflowed (big text). Born-digital only; falls back to magnify with a notice when no text layer.
   * - "split": lossless vector grid split (N×M columns/rows) via pdf-lib crop boxes, with interactive cut lines and margin trimming. No WASM engine needed.
   */
  layout?: "magnify" | "preserve" | "reflow" | "hybrid" | "split";
  /** [reflow only] font scale multiplier (1.0 ≈ 12pt). */
  fontScale?: number;
  /** [reflow only] trim white margins. Default true. (preserve always trims.) */
  trimMargins?: boolean;
  /** [reflow only] column handling: limit to 1, 2 or 4 columns, or "auto" to detect. */
  columns?: 1 | 2 | 4 | "auto";
  /** [split only] lossless N×M column/row crop split options. */
  split?: ColumnSplitOptions;
  /** progress callback as pages are processed. */
  onProgress?: (p: { page: number; total: number }) => void;
  /**
   * Engine arrival progress, reported before the first page. Separate from
   * onProgress because on a first visit the download dwarfs the conversion.
   */
  onEngineProgress?: (p: { loaded: number; total: number; source: EngineSource }) => void;
  /** notice callback for non-fatal events (e.g. "noTextLayerFallback"). */
  onNotice?: (code: string) => void;
  /** aborts the conversion: the worker is killed, and the promise rejects with an AbortError. */
  signal?: AbortSignal;
}

/**
 * Built-in device presets (pixels + dpi).
 *
 * NOTE: sensible starting values; exact pixel/dpi tuning is calibrated against
 * real on-device output (see docs/build-notes.md).
 */
export const DEVICES = {
  phone: { width: 800, height: 1280, dpi: 167 } as Required<DeviceProfile>,
  tablet: { width: 1200, height: 1600, dpi: 150 } as Required<DeviceProfile>,
};

/** 12pt baseline that fontScale multiplies (k2pdfopt -fs is absolute points). */
const FONT_BASE_PT = 12;

/**
 * Convert options to k2pdfopt option flags (WITHOUT input/output paths or -x;
 * the runner adds those).
 */
export function optionsToArgs(opts: ConvertOptions = {}): string[] {
  const args: string[] = [];
  const layout = opts.layout ?? "magnify";

  if (layout === "magnify") {
    // Native output + auto column/region detection: each detected column/region
    // becomes its own page magnified to the device width (bigger text), while
    // colors and within-region layout are preserved. Single-column pages stay
    // fit-width (no line breaking). k2pdfopt "2col" = -n -wrap- -col 2 -vb -2 -t.
    args.push("-mode", "2col");
  } else if (layout === "preserve") {
    // Fit-width, portrait (-ls-), no text re-flow, native PDF output. This is
    // k2pdfopt's documented "best way to preserve the original layout" — keeps
    // colors, boxes and relative sizes; the page stays a single page.
    args.push("-mode", "fw", "-ls-");
  } else {
    // reflow: intentionally NO -mode flag — k2pdfopt's *default* behavior is
    // full text re-flow (verified: emits flowed word stream). The reflow-only
    // knobs below (columns/fontScale/margins) tune that default.
    if (opts.columns === 1 || opts.columns === 2 || opts.columns === 4) {
      args.push("-col", String(opts.columns));
    }
    if (typeof opts.fontScale === "number" && opts.fontScale > 0) {
      args.push("-fs", (opts.fontScale * FONT_BASE_PT).toFixed(1));
    }
    // k2pdfopt auto-trims margins by default; only act when explicitly disabled.
    if (opts.trimMargins === false) {
      args.push("-m", "0");
    }
  }

  const dev = opts.device ?? "phone";
  const profile: DeviceProfile =
    typeof dev === "string" ? DEVICES[dev] ?? DEVICES.phone : dev;
  args.push("-w", String(profile.width), "-h", String(profile.height));
  if (typeof profile.dpi === "number") args.push("-dpi", String(profile.dpi));

  // Always output in color (k2pdfopt defaults to grayscale otherwise).
  args.push("-c");

  return args;
}

/**
 * k2pdfopt args to convert ONE band of a source page via a crop box.
 * "multi" bands reuse the magnify (2col) mapping; "full" bands reuse reflow.
 * The crop box is emitted as -cbox<page> left,top,width,height in INCHES,
 * measured from the page's upper-left corner (k2pdfopt's -cbox convention).
 */
export function bandArgs(
  band: Band,
  srcPage1: number,
  opts: { device?: ConvertOptions["device"] } = {},
): string[] {
  const layout = band.type === "multi" ? "magnify" : "reflow";
  const base = optionsToArgs({ layout, device: opts.device });
  const inch = (pt: number) => (pt / 72).toFixed(3);
  const { x, y, w, h } = band.rect;
  const box = `${inch(x)},${inch(y)},${inch(w)},${inch(h)}`;
  return [`-cbox${srcPage1}`, box, "-p", String(srcPage1), ...base];
}
