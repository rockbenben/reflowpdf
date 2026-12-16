/**
 * Lossless vector N×M column/row PDF splitter using pdf-lib.
 *
 * Clones each source page node and rewrites MediaBox/CropBox per tile so
 * vector text, graphics, colors, hyperlinks (Annots), and outline bookmarks
 * (via coordinate-aware destination mapping) are preserved without rasterization.
 *
 * Pure module (no DOM/browser APIs) — shared by the browser worker and tests.
 */
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRef, type PDFObject } from "pdf-lib";
import type { TextItem } from "./segment.js";

export interface SplitLayout {
  /** Number of columns (1..12). Default: 3. */
  columns?: number;
  /** Number of rows (1..12). Default: 1. */
  rows?: number;
  /**
   * Normalized [0..1] visual left-to-right cut positions, length = columns + 1.
   * Outer cuts trim left/right margins; inner cuts divide columns.
   */
  colCuts?: number[];
  /**
   * Normalized [0..1] visual top-to-bottom cut positions, length = rows + 1.
   * Outer cuts trim top/bottom margins; inner cuts divide rows.
   */
  rowCuts?: number[];
  /** Extra overlap (points, 0..72) added around interior cut edges. Default: 0. */
  overlapPt?: number;
  /** Zero-based source columns in output order. A full permutation overrides legacy direction flags. */
  columnOrder?: number[];
  /** Zero-based source tiles (row * columns + column) in output order. Overrides column order. */
  tileOrder?: number[];
  /** Right-to-left column reading order. Default: false. */
  rtl?: boolean;
  /**
   * On odd 1-based pages (1, 3, 5...), place the last column in reading order
   * first (useful for tri-fold brochures whose front cover sits on the last panel).
   */
  oddLastColFirst?: boolean;
}

export interface SplitRule {
  scope: "odd" | "even" | "range";
  pages?: string;
  layout: SplitLayout;
}

export interface ColumnSplitOptions extends SplitLayout {
  /** Original page numbers to keep whole, overriding every layout. */
  skipPages?: string;
  rules?: SplitRule[];
}

/** Explicit page ranges take priority over parity, regardless of creation order. */
export function splitResolver<T extends SplitRule>(rules: T[] = []) {
  const ranges = new Map<number, T>();
  const odd = rules.find(r => r.scope === "odd");
  const even = rules.find(r => r.scope === "even");
  for (const rule of rules) {
    if (rule.scope !== "range") continue;
    for (const page of parsePageRanges(rule.pages ?? "")) ranges.set(page, rule);
  }
  return (page: number) => ranges.get(page) ?? (page % 2 ? odd : even);
}

type Bounds = [number, number, number, number];

/** Normalized visual rectangles in reading order. Dimensions include PDF UserUnit. */
export function splitTiles(opts: SplitLayout, pageNum1: number, sideW: number, sideH: number) {
  const colCuts = sanitizeCuts(opts.colCuts, opts.columns ?? 3);
  const rowCuts = sanitizeCuts(opts.rowCuts, opts.rows ?? 1);
  const nCols = colCuts.length - 1;
  const nRows = rowCuts.length - 1;
  const ov = Math.min(72, Math.max(0, Number.isFinite(opts.overlapPt) ? opts.overlapPt! : 0));
  const tiles: Array<{ bounds: Bounds; core: Bounds }> = [];
  for (const id of buildTileOrder(nCols, nRows, opts, pageNum1)) {
    const i = id % nCols;
    const j = Math.floor(id / nCols);
    const u0 = sideW > 0 ? Math.max(0, colCuts[i] - (i > 0 ? ov / 2 / sideW : 0)) : colCuts[i];
    const u1 =
      sideW > 0
        ? Math.min(1, colCuts[i + 1] + (i < nCols - 1 ? ov / 2 / sideW : 0))
        : colCuts[i + 1];
    const v0 = sideH > 0 ? Math.max(0, rowCuts[j] - (j > 0 ? ov / 2 / sideH : 0)) : rowCuts[j];
    const v1 =
      sideH > 0
        ? Math.min(1, rowCuts[j + 1] + (j < nRows - 1 ? ov / 2 / sideH : 0))
        : rowCuts[j + 1];
    tiles.push({
      bounds: [u0, u1, v0, v1],
      core: [colCuts[i], colCuts[i + 1], rowCuts[j], rowCuts[j + 1]],
    });
  }
  return tiles;
}

const MAX_SPLITS = 12;
const MAX_PAGE_RANGE = 100_000;
const MIN_CUT_GAP = 0.005;

/** Generate evenly spaced normalized cuts [0, 1/n, ..., 1] for `count` bands (clamped 1..12). */
export function evenCuts(count: number): number[] {
  const n = Math.min(MAX_SPLITS, Math.max(1, Math.round(Number.isFinite(count) ? count : 1)));
  return Array.from({ length: n + 1 }, (_, i) => i / n);
}

/**
 * Parse a 1-based comma-separated page/range specification (e.g. "1, 8-9").
 * Rejects 0, negative numbers, reversed ranges (e.g. "9-8"), or malformed tokens.
 */
export function parsePageRanges(spec: string, pageCount?: number): Set<number> {
  const out = new Set<number>();
  const trimmed = spec.trim();
  if (!trimmed) return out;
  for (const rawPart of trimmed.split(",")) {
    const part = rawPart.trim();
    if (!part && pageCount === undefined) continue;
    const m = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) throw new Error(`Invalid page range token: "${part}"`);
    const start = Number(m[1]);
    const endRaw = m[2] !== undefined ? Number(m[2]) : start;
    if (start < 1 || endRaw < 1) {
      throw new Error(`Page numbers must be >= 1: "${part}"`);
    }
    if (start > endRaw) {
      throw new Error(`Reversed page range: "${part}"`);
    }
    if (pageCount !== undefined && endRaw > Math.min(pageCount, MAX_PAGE_RANGE)) {
      throw new Error("Page range exceeds the document");
    }
    const end = Math.min(endRaw, MAX_PAGE_RANGE);
    for (let p = start; p <= end; p++) out.add(p);
  }
  return out;
}

export function validOrder(order: number[] | undefined, count: number): order is number[] {
  return Array.isArray(order) && order.length === count && new Set(order).size === count &&
    Array.from(order).every(c => Number.isInteger(c) && c >= 0 && c < count);
}

/**
 * Compute the 0-based visual left-to-right column indices in output reading order.
 * Callers index `colCuts[i]..colCuts[i + 1]` directly using each returned `i`
 * (avoiding double-reversal when combining RTL with odd-page-last-column-first).
 */
export function buildColumnOrder(
  nCols: number,
  opts: SplitLayout & { pageNum1: number },
): number[] {
  if (validOrder(opts.columnOrder, nCols)) return opts.columnOrder.slice();
  const order = Array.from({ length: nCols }, (_, i) => i);
  if (opts.rtl) order.reverse();
  if (opts.oddLastColFirst && nCols > 1 && opts.pageNum1 % 2 === 1) {
    const last = order.pop()!;
    order.unshift(last);
  }
  return order;
}

/** Stable visual IDs run left to right across each row, independently of output order. */
export function buildTileOrder(columns: number, rows: number, layout: SplitLayout, pageNum1: number): number[] {
  if (validOrder(layout.tileOrder, columns * rows)) return layout.tileOrder.slice();
  return buildColumnOrder(columns, { ...layout, pageNum1 }).flatMap(column =>
    Array.from({ length: rows }, (_, row) => row * columns + column),
  );
}

/**
 * Map normalized visual tile bounds (u0..u1 left→right, v0..v1 top→bottom)
 * to a PDF user-space [llx, lly, urx, ury] rectangle accounting for /Rotate.
 */
export function computeTileBox(
  box: { x: number; y: number; width: number; height: number },
  rotDeg: number,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
): [number, number, number, number] {
  const rot = ((rotDeg % 360) + 360) % 360;
  const { x, y, width: w, height: h } = box;
  const pt = (a: number, b: number): [number, number] => {
    if (rot === 90) return [x + b * w, y + a * h];
    if (rot === 180) return [x + (1 - a) * w, y + b * h];
    if (rot === 270) return [x + (1 - b) * w, y + (1 - a) * h];
    return [x + a * w, y + (1 - b) * h];
  };
  const p = pt(u0, v0);
  const q = pt(u1, v1);
  return [
    Math.min(p[0], q[0]),
    Math.min(p[1], q[1]),
    Math.max(p[0], q[0]),
    Math.max(p[1], q[1]),
  ];
}

function sanitizeCuts(raw: number[] | undefined, count: number): number[] {
  if (!raw || raw.length < 2) return evenCuts(count);
  const clamped = raw.map((v) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0));
  // Enforce strictly increasing cuts with a tiny minimum gap so zero-area boxes cannot occur.
  const out: number[] = [Math.min(1 - (clamped.length - 1) * MIN_CUT_GAP, clamped[0])];
  for (let i = 1; i < clamped.length; i++) {
    const minAllowed = out[i - 1] + MIN_CUT_GAP;
    const maxAllowed = 1 - (clamped.length - 1 - i) * MIN_CUT_GAP;
    out.push(Math.min(maxAllowed, Math.max(minAllowed, clamped[i])));
  }
  return out;
}

/**
 * Auto-detect vertical column gutters and outer content bounds from page text items.
 * Returns normalized colCuts/rowCuts (ready for splitPdfColumns), or null when
 * no reliable multi-column gutters can be found.
 */
export function detectColumnCuts(
  items: TextItem[],
  pageW: number,
  pageH: number,
  targetCols?: number,
): { colCuts: number[]; rowCuts: number[]; detectedCols: number } | null {
  if (pageW <= 0 || pageH <= 0) return null;
  const valid = items.filter(
    (it) =>
      it.x1 > it.x0 &&
      it.y1 > it.y0 &&
      it.x1 > 0 &&
      it.x0 < pageW &&
      it.y1 > 0 &&
      it.y0 < pageH,
  );
  if (valid.length < 4) return null;

  const pad = 6;
  const minX = Math.max(0, Math.min(...valid.map((i) => i.x0)) - pad);
  const maxX = Math.min(pageW, Math.max(...valid.map((i) => i.x1)) + pad);
  const minY = Math.max(0, Math.min(...valid.map((i) => i.y0)) - pad);
  const maxY = Math.min(pageH, Math.max(...valid.map((i) => i.y1)) + pad);
  const contentW = maxX - minX;
  if (contentW <= 0 || maxY <= minY) return null;

  const xStart = Math.floor(minX);
  const xEnd = Math.ceil(maxX);
  const len = xEnd - xStart;
  if (len <= 0) return null;

  const hist = new Uint32Array(len);
  for (const it of valid) {
    const a = Math.max(0, Math.floor(it.x0) - xStart);
    const b = Math.min(len - 1, Math.ceil(it.x1) - xStart);
    for (let x = a; x <= b; x++) hist[x]++;
  }

  const nonZero: number[] = [];
  for (let x = 0; x < len; x++) if (hist[x] > 0) nonZero.push(hist[x]);
  if (nonZero.length === 0) return null;
  nonZero.sort((a, b) => a - b);
  const median = nonZero[Math.floor(nonZero.length / 2)];
  const threshold = Math.floor(median * 0.08);

  interface Valley {
    center: number;
    width: number;
  }
  const valleys: Valley[] = [];
  let inValley = false;
  let vStart = 0;
  for (let x = 0; x <= len; x++) {
    const isLow = x < len && hist[x] <= threshold;
    if (isLow && !inValley) {
      inValley = true;
      vStart = x;
    } else if (!isLow && inValley) {
      inValley = false;
      const width = x - vStart;
      const center = xStart + vStart + width / 2;
      if (width >= 10 && center - minX >= 0.12 * contentW && maxX - center >= 0.12 * contentW) {
        valleys.push({ center, width });
      }
    }
  }

  if (valleys.length === 0) return null;

  // Sort widest-first for greedy spaced selection
  const byWidth = [...valleys].sort((a, b) => b.width - a.width);
  const picked: number[] = [];

  if (targetCols !== undefined && targetCols >= 2) {
    const need = targetCols - 1;
    const minSep = 0.1 * contentW;
    for (const v of byWidth) {
      if (picked.every((c) => Math.abs(c - v.center) >= minSep)) {
        picked.push(v.center);
        if (picked.length === need) break;
      }
    }
    if (picked.length < need) return null;
  } else {
    const minSep = 0.12 * contentW;
    for (const v of byWidth) {
      if (picked.every((c) => Math.abs(c - v.center) >= minSep)) {
        picked.push(v.center);
        if (picked.length === MAX_SPLITS - 1) break;
      }
    }
    if (picked.length === 0) return null;
  }

  picked.sort((a, b) => a - b);
  const colCuts = [minX / pageW, ...picked.map((c) => c / pageW), maxX / pageW];
  const rowCuts = [minY / pageH, maxY / pageH];
  return { colCuts, rowCuts, detectedCols: picked.length + 1 };
}

interface Tile {
  ref: PDFRef;
  box: [number, number, number, number];
  rotation: number;
  tolerance: number;
}

type Point = [number, number];

function visualStart([left, bottom, right, top]: Tile["box"], rotation: number): Point {
  return [
    rotation === 180 || rotation === 270 ? right : left,
    rotation === 90 || rotation === 180 ? bottom : top,
  ];
}

interface SplitPage {
  tiles: Tile[];
  cover?: { source: Point; target: Point; margin: number };
}

// Links, outlines and named destinations all use the same explicit destination
// arrays. Visit direct children only: indirect objects are enumerated separately,
// so cyclic page/outline references never cause a recursive walk.
function remapDestinations(doc: PDFDocument, byPage: Map<PDFRef, SplitPage>) {
  function visit(obj: PDFObject) {
    if (obj instanceof PDFDict) {
      for (const child of obj.values()) visit(child);
      return;
    }
    if (!(obj instanceof PDFArray)) return;
    const page = obj.get(0);
    const split = page instanceof PDFRef ? byPage.get(page) : undefined;
    if (!split || !(obj.get(1) instanceof PDFName)) {
      for (let i = 0; i < obj.size(); i++) visit(obj.get(i));
      return;
    }

    const { tiles, cover } = split;
    const coord = (i: number) => {
      const n = obj.lookup(i);
      return n instanceof PDFNumber ? n.asNumber() : undefined;
    };
    let x: number | undefined;
    let y: number | undefined;
    switch (obj.get(1).toString()) {
      case "/XYZ":
        x = coord(2);
        y = coord(3);
        // A page-start XYZ anchor can be inset by a point. Keep it on the
        // cover (which reuses the source ref), with coordinates inside its crop.
        if (
          cover && x !== undefined && y !== undefined &&
          Math.abs(x - cover.source[0]) <= cover.margin &&
          Math.abs(y - cover.source[1]) <= cover.margin
        ) {
          obj.set(2, PDFNumber.of(cover.target[0]));
          obj.set(3, PDFNumber.of(cover.target[1]));
          return;
        }
        break;
      case "/FitH":
      case "/FitBH":
        y = coord(2);
        break;
      case "/FitV":
      case "/FitBV":
        x = coord(2);
        break;
      case "/FitR": {
        const [left, bottom, right, top] = [2, 3, 4, 5].map(coord);
        if (left !== undefined && right !== undefined) x = (left + right) / 2;
        if (bottom !== undefined && top !== undefined) y = (bottom + top) / 2;
        break;
      }
      default:
        return; // Whole-page destinations keep the first tile in reading order.
    }
    // Use the unexpanded grid. On a shared edge prefer the tile starting
    // there (visual left/top), regardless of rotation or output order.
    // Null coordinates leave that axis unconstrained.
    let best = Infinity;
    let bestStarts = -1;
    for (const { ref, box, rotation, tolerance } of tiles) {
      const [left, bottom, right, top] = box;
      const dx = x === undefined ? 0 : Math.max(left - x, 0, x - right);
      const dy = y === undefined ? 0 : Math.max(bottom - y, 0, y - top);
      // Treat roundoff at a shared edge as zero on both sides before resolving ties.
      const distance = (dx <= tolerance ? 0 : dx * dx) + (dy <= tolerance ? 0 : dy * dy);
      const [startX, startY] = visualStart(box, rotation);
      const starts =
        Number(x !== undefined && Math.abs(x - startX) <= tolerance) +
        Number(y !== undefined && Math.abs(y - startY) <= tolerance);
      if (distance < best || (distance === best && starts > bestStarts)) {
        obj.set(0, ref);
        best = distance;
        bestStarts = starts;
      }
    }
  }
  for (const [, object] of doc.context.enumerateIndirectObjects()) visit(object);
}

/**
 * Losslessly split each non-skipped page of `input` into grid tiles using MediaBox/CropBox.
 */
export async function splitPdfColumns(
  input: Uint8Array,
  opts: ColumnSplitOptions = {},
  onProgress?: (page: number, total: number) => void,
): Promise<Uint8Array> {
  const resolve = splitResolver(opts.rules);
  const skip = parsePageRanges(opts.skipPages ?? "");

  const doc = await PDFDocument.load(input, { updateMetadata: false });
  const ctx = doc.context;
  const pages = doc.getPages();
  const tree = doc.catalog.Pages();
  const rootRef = doc.catalog.get(PDFName.of("Pages"));
  const kids = ctx.obj([]);
  const byPage = new Map<PDFRef, SplitPage>();
  const assigned = new Set<PDFDict>();

  for (let n = 0; n < pages.length; n++) {
    const page = pages[n];
    const node = page.node;

    // Materialize inheritable attributes directly on the page node before cloning
    // or reparenting to the flattened /Pages root.
    for (const k of ["Resources", "MediaBox", "CropBox", "Rotate"] as const) {
      const v = node.getInheritableAttribute(PDFName.of(k));
      if (v) node.set(PDFName.of(k), v);
    }
    if (rootRef) node.set(PDFName.of("Parent"), rootRef);

    if (skip.has(n + 1)) {
      kids.push(page.ref);
      onProgress?.(n + 1, pages.length);
      continue;
    }

    const box = page.getCropBox();
    // Allow a few rounding steps when mapping normalized cuts to page coordinates.
    const tolerance =
      8 * Number.EPSILON * Math.max(1, Math.abs(box.x), Math.abs(box.y), box.width, box.height);
    // Each page can use a different number of physical points per user-space unit.
    const unit = node.lookup(PDFName.of("UserUnit"));
    const userUnit = unit instanceof PDFNumber ? unit.asNumber() : 1;
    const unitScale = Number.isFinite(userUnit) && userUnit > 0 ? userUnit : 1;
    const rot = ((page.getRotation().angle % 360) + 360) % 360;
    const sideW = rot % 180 ? box.height : box.width;
    const sideH = rot % 180 ? box.width : box.height;
    const layout = resolve(n + 1)?.layout ?? opts;
    const tiles = splitTiles(layout, n + 1, sideW * unitScale, sideH * unitScale)
      .map(({ bounds, core }) => ({
        crop: computeTileBox(box, rot, ...bounds),
        core: computeTileBox(box, rot, ...core),
      }));

    const annots = node.Annots();
    const output: Tile[] = [];
    const split: SplitPage = { tiles: output };
    // A page-start bookmark follows the first output panel, including custom brochure layouts.
    const count = sanitizeCuts(layout.colCuts, layout.columns ?? 3).length - 1;
    const coverFirst = validOrder(layout.tileOrder, tiles.length)
      ? layout.tileOrder[0] !== 0
      : validOrder(layout.columnOrder, count)
        ? layout.columnOrder[0] !== 0
        : layout.oddLastColFirst && (n + 1) % 2 === 1 && count > 1;
    if (coverFirst) {
      const { x, y, width, height } = box;
      split.cover = {
        source: visualStart([x, y, x + width, y + height], rot),
        target: visualStart(tiles[0].crop, rot),
        margin: 1 / userUnit,
      };
    }
    byPage.set(page.ref, split);
    for (const [k, { crop: t, core }] of tiles.entries()) {
      const leaf = node.clone(ctx);
      const ref = k === 0 ? page.ref : ctx.register(leaf);
      if (k === 0) ctx.assign(ref, leaf);
      output.push({ ref, box: core, rotation: rot, tolerance });
      leaf.set(PDFName.of("MediaBox"), ctx.obj(t));
      leaf.set(PDFName.of("CropBox"), ctx.obj(t));
      for (const b of ["TrimBox", "BleedBox", "ArtBox"]) leaf.delete(PDFName.of(b));

      if (annots) {
        const keep = ctx.obj([]);
        for (let a = 0; a < annots.size(); a++) {
          const annot = annots.lookup(a);
          if (!(annot instanceof PDFDict)) continue;
          const rect = annot.lookup(PDFName.of("Rect"));
          if (!(rect instanceof PDFArray) || rect.size() < 4) continue;
          const n0 = rect.lookup(0);
          const n1 = rect.lookup(1);
          const n2 = rect.lookup(2);
          const n3 = rect.lookup(3);
          if (
            !(n0 instanceof PDFNumber) ||
            !(n1 instanceof PDFNumber) ||
            !(n2 instanceof PDFNumber) ||
            !(n3 instanceof PDFNumber)
          ) {
            continue;
          }
          const mx = (n0.asNumber() + n2.asNumber()) / 2;
          const my = (n1.asNumber() + n3.asNumber()) / 2;
          if (mx >= t[0] && mx <= t[2] && my >= t[1] && my <= t[3]) {
            // An annotation can appear on both sides of an overlapping cut.
            // Keep its original identity once and give each copy its own /P.
            const copy = assigned.has(annot) ? annot.clone(ctx) : annot;
            assigned.add(annot);
            copy.set(PDFName.of("P"), ref);
            keep.push(copy === annot ? annots.get(a) : ctx.register(copy));
          }
        }
        leaf.set(PDFName.of("Annots"), keep);
      }

      kids.push(ref);
    }

    onProgress?.(n + 1, pages.length);
  }

  tree.set(PDFName.of("Kids"), kids);
  tree.set(PDFName.of("Count"), ctx.obj(kids.size()));
  remapDestinations(doc, byPage);
  return doc.save();
}
