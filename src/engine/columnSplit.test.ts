import { describe, it, expect, vi } from "vitest";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFString, degrees } from "pdf-lib";
import {
  evenCuts,
  parsePageRanges,
  buildColumnOrder,
  buildTileOrder,
  computeTileBox,
  detectColumnCuts,
  splitPdfColumns,
} from "./columnSplit.js";
import type { TextItem } from "./segment.js";

describe("evenCuts", () => {
  it("generates evenly spaced cuts and clamps count to 1..12", () => {
    expect(evenCuts(3)).toEqual([0, 1 / 3, 2 / 3, 1]);
    expect(evenCuts(0)).toEqual([0, 1]);
    expect(evenCuts(99)).toHaveLength(13);
  });
});

describe("parsePageRanges", () => {
  it("parses single pages, ranges, and whitespace", () => {
    expect(Array.from(parsePageRanges(""))).toEqual([]);
    expect(Array.from(parsePageRanges("1, 3-5, 8"))).toEqual([1, 3, 4, 5, 8]);
  });

  it("rejects 0, reversed ranges, and malformed tokens", () => {
    expect(() => parsePageRanges("0")).toThrow();
    expect(() => parsePageRanges("9-8")).toThrow();
    expect(() => parsePageRanges("1, abc")).toThrow();
    expect(() => parsePageRanges("2-4", 3)).toThrow();
    expect(() => parsePageRanges("2,", 3)).toThrow();
  });
});

describe("buildTileOrder", () => {
  it("uses complete tile orders and falls back to the existing column sequence otherwise", () => {
    const layout = { columnOrder: [2, 0, 1] };
    for (const tileOrder of [undefined, [0, 1], [1, 2, 3, 4, 5, 5], [0, 1, 2, 3, 4, 6]]) {
      expect(buildTileOrder(3, 2, { ...layout, tileOrder }, 1)).toEqual([2, 5, 0, 3, 1, 4]);
    }
    const custom = [5, 2, 0, 1, 4, 3];
    expect(buildTileOrder(3, 2, { ...layout, tileOrder: custom }, 1)).toEqual(custom);
  });
});

describe("buildColumnOrder", () => {
  it("accepts only complete permutations and prioritizes them over legacy flags", () => {
    const opts = { pageNum1: 1, rtl: true, oddLastColFirst: true };
    expect(buildColumnOrder(3, { ...opts, columnOrder: [1, 2, 0] })).toEqual([1, 2, 0]);
    for (const columnOrder of [[1], [1, 1, 2], [-1, 0, 1], [0, 1, 3], [0, 1, 1.5]]) {
      expect(buildColumnOrder(3, { ...opts, columnOrder })).toEqual([0, 2, 1]);
    }
  });

  it("handles LTR, RTL, oddLastColFirst, and combined RTL + oddLastColFirst without double reversal", () => {
    // 3 columns: visual 0, 1, 2
    expect(buildColumnOrder(3, { pageNum1: 1 })).toEqual([0, 1, 2]);
    expect(buildColumnOrder(3, { rtl: true, pageNum1: 1 })).toEqual([2, 1, 0]);
    // Odd page moves last column in reading order to front
    expect(buildColumnOrder(3, { oddLastColFirst: true, pageNum1: 1 })).toEqual([2, 0, 1]);
    // Even page keeps normal order
    expect(buildColumnOrder(3, { oddLastColFirst: true, pageNum1: 2 })).toEqual([0, 1, 2]);
    // RTL reading order is [2, 1, 0]; last in reading order is visual 0 → moved to front: [0, 2, 1]
    expect(buildColumnOrder(3, { rtl: true, oddLastColFirst: true, pageNum1: 1 })).toEqual([0, 2, 1]);
  });
});

describe("computeTileBox", () => {
  const box = { x: 0, y: 0, width: 600, height: 800 };

  it("maps top-left visual fractions to PDF bottom-left coordinates for 0° rotation", () => {
    // Middle column, top half
    expect(computeTileBox(box, 0, 1 / 3, 2 / 3, 0, 0.5)).toEqual([200, 400, 400, 800]);
  });

  it("handles 90°, 180°, and 270° rotations", () => {
    expect(computeTileBox(box, 90, 0, 0.5, 0, 1)).toEqual([0, 0, 600, 400]);
    expect(computeTileBox(box, 180, 0, 0.5, 0, 1)).toEqual([300, 0, 600, 800]);
    expect(computeTileBox(box, 270, 0, 0.5, 0, 1)).toEqual([0, 400, 600, 800]);
  });
});

describe("splitPdfColumns", () => {
  async function createTestPdf(pageCount: number, w = 900, h = 600): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    for (let i = 0; i < pageCount; i++) {
      const p = doc.addPage([w, h]);
      p.drawText(`Page ${i + 1}`, { x: 50, y: h - 50, size: 12 });
    }
    return doc.save();
  }

  it("uses original page numbers and prioritizes whole pages, ranges, then parity", async () => {
    const data = await splitPdfColumns(await createTestPdf(5), {
      skipPages: "3",
      rules: [
        { scope: "range", pages: "2-3, 5", layout: { columns: 1, rows: 2 } },
        { scope: "odd", layout: { columns: 2, colCuts: [0, 0.4, 1], rtl: true, overlapPt: 10 } },
        { scope: "even", layout: { columns: 1, colCuts: [0.1, 0.9] } },
      ],
    });
    const output = await PDFDocument.load(data);
    expect(output.getPages().map(p => {
      const { x, y, width, height } = p.getCropBox();
      return [x, y, width, height].map(Math.round);
    })).toEqual([
      [355, 0, 545, 600], [0, 0, 365, 600],
      [0, 300, 900, 300], [0, 0, 900, 300],
      [0, 0, 900, 600], [90, 0, 720, 600],
      [0, 300, 900, 300], [0, 0, 900, 300],
    ]);
  });

  it("splits a 2-page PDF into 3 columns × 1 row (6 pages) with exact crop boxes", async () => {
    const src = await createTestPdf(2, 900, 600);
    const onProgress = vi.fn();
    const out = await splitPdfColumns(src, { columns: 3, rows: 1 }, onProgress);

    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(6);
    expect(onProgress).toHaveBeenNthCalledWith(1, 1, 2);
    expect(onProgress).toHaveBeenNthCalledWith(2, 2, 2);

    const p0 = doc.getPage(0).getCropBox();
    const p1 = doc.getPage(1).getCropBox();
    const p2 = doc.getPage(2).getCropBox();
    expect(p0).toEqual({ x: 0, y: 0, width: 300, height: 600 });
    expect(p1).toEqual({ x: 300, y: 0, width: 300, height: 600 });
    expect(p2).toEqual({ x: 600, y: 0, width: 300, height: 600 });
  });

  it("splits 2×2 grid with uneven custom cuts, margin trim, and overlap", async () => {
    const src = await createTestPdf(1, 1000, 1000);
    const out = await splitPdfColumns(src, {
      columns: 2,
      rows: 2,
      colCuts: [0.1, 0.4, 0.9],
      rowCuts: [0.1, 0.6, 0.9],
      overlapPt: 20,
    });
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(4);
    // Col 0 (0.1..0.4 + 10pt right overlap = 100..410), Row 0 (0.1..0.6 + 10pt bottom overlap)
    const first = doc.getPage(0).getCropBox();
    expect(first.x).toBeCloseTo(100, 3);
    expect(first.width).toBeCloseTo(310, 3);
    expect(first.y).toBeCloseTo(390, 3); // 1000 * (1 - 0.6) - 10
    expect(first.height).toBeCloseTo(510, 3);
  });

  it("exports independent cells in arbitrary order without changing other pages", async () => {
    const src = await createTestPdf(2, 800, 600);
    const out = await splitPdfColumns(src, {
      columns: 2, rows: 2,
      rules: [{ scope: "odd", layout: { columns: 2, rows: 2, tileOrder: [3, 0, 1, 2] } }],
    });
    const task = getDocument({ data: out });
    try {
      const pdf = await task.promise;
      const views = await Promise.all(Array.from({ length: pdf.numPages }, async (_, i) =>
        (await pdf.getPage(i + 1)).view));
      const a1 = [0, 300, 400, 600], b1 = [400, 300, 800, 600];
      const a2 = [0, 0, 400, 300], b2 = [400, 0, 800, 300];
      expect(views).toEqual([b2, a1, b1, a2, a1, a2, b1, b2]);
    } finally {
      await task.destroy();
    }
  });

  it("exports custom odd and even columns top to bottom with range and skip overrides", async () => {
    const src = await createTestPdf(4, 900, 600);
    const out = await splitPdfColumns(src, {
      rules: [
        { scope: "odd", layout: { columns: 3, rows: 2, columnOrder: [2, 0, 1] } },
        { scope: "even", layout: { columns: 3, columnOrder: [1, 2, 0] } },
        { scope: "range", pages: "3", layout: { columns: 2, columnOrder: [1, 0] } },
      ],
      skipPages: "4",
    });
    const doc = await PDFDocument.load(out);
    expect(doc.getPages().map(page => {
      const { x, y, width } = page.getCropBox();
      return [x, y, width];
    })).toEqual([
      [600, 300, 300], [600, 0, 300], [0, 300, 300], [0, 0, 300], [300, 300, 300], [300, 0, 300],
      [300, 0, 300], [600, 0, 300], [0, 0, 300], [450, 0, 450], [0, 0, 450], [0, 0, 900],
    ]);
  });

  it("supports skipPages, oddLastColFirst, and RTL + oddLastColFirst", async () => {
    const src = await createTestPdf(3, 900, 600);
    const out = await splitPdfColumns(src, {
      columns: 3,
      rows: 1,
      skipPages: "2",
      rtl: true,
      oddLastColFirst: true,
    });
    const doc = await PDFDocument.load(out);
    // Page 1 → 3 tiles, Page 2 skipped → 1 tile, Page 3 → 3 tiles = 7 pages
    expect(doc.getPageCount()).toBe(7);

    // Page 1 (odd): RTL [2,1,0] with oddLastColFirst → [0, 2, 1]
    expect(doc.getPage(0).getCropBox().x).toBeCloseTo(0, 3);
    expect(doc.getPage(1).getCropBox().x).toBeCloseTo(600, 3);
    expect(doc.getPage(2).getCropBox().x).toBeCloseTo(300, 3);

    // Page 2 (skipped): full 900px width
    expect(doc.getPage(3).getCropBox()).toEqual({ x: 0, y: 0, width: 900, height: 600 });

    // Page 3 (odd): [0, 2, 1]
    expect(doc.getPage(4).getCropBox().x).toBeCloseTo(0, 3);
  });

  it("handles rotated pages (90, 180, 270)", async () => {
    const doc = await PDFDocument.create();
    doc.addPage([600, 900]).setRotation(degrees(90));
    doc.addPage([900, 600]).setRotation(degrees(180));
    doc.addPage([600, 900]).setRotation(degrees(270));
    const out = await splitPdfColumns(await doc.save(), { columns: 3, rows: 1 });
    const res = await PDFDocument.load(out);
    expect(res.getPageCount()).toBe(9);
    // Rotated 90° page has visual width 900 → 3 strips along PDF y-axis (0..300, 300..600, 600..900)
    expect(res.getPage(0).getCropBox()).toEqual({ x: 0, y: 0, width: 600, height: 300 });
    expect(res.getPage(1).getCropBox()).toEqual({ x: 0, y: 300, width: 600, height: 300 });
    // Rotated 180° page: visual left→right maps to PDF x=900→0
    const p180 = res.getPage(3).getCropBox();
    expect(p180.x).toBeCloseTo(600, 3);
    expect(p180.y).toBeCloseTo(0, 3);
    expect(p180.width).toBeCloseTo(300, 3);
    expect(p180.height).toBeCloseTo(600, 3);
    // Rotated 270° page: visual left→right maps to PDF y=900→0
    const p270 = res.getPage(6).getCropBox();
    expect(p270.x).toBeCloseTo(0, 3);
    expect(p270.y).toBeCloseTo(600, 3);
    expect(p270.width).toBeCloseTo(600, 3);
    expect(p270.height).toBeCloseTo(300, 3);
  });

  it.each([
    { columns: 3, oddLastColFirst: true },
    { rules: [{ scope: "odd" as const, layout: { columns: 3, columnOrder: [2, 0, 1] } }] },
  ])("keeps page-start bookmarks on the cover with %o", async (options) => {
    const doc = await PDFDocument.create();
    const ctx = doc.context;
    const first = doc.addPage([792, 612]);
    doc.addPage([792, 612]);
    const third = doc.addPage([842, 595]);
    const section = ctx.register(ctx.obj({
      Title: PDFString.of("Section"), Dest: [first.ref, "XYZ", 1, 420, null],
    }));
    const next = ctx.register(ctx.obj({
      Title: PDFString.of("Second cover"), Next: section,
      A: { S: "GoTo", D: [third.ref, "XYZ", 1, 595, null] },
    }));
    const start = ctx.register(ctx.obj({
      Title: PDFString.of("First cover"), Next: next, Dest: [first.ref, "XYZ", 0, 612, null],
    }));
    doc.catalog.set(PDFName.of("Outlines"), ctx.obj({ First: start, Last: section, Count: 3 }));

    const data = await splitPdfColumns(await doc.save(), options);
    const task = getDocument({ data });
    try {
      const pdf = await task.promise;
      const outline = await pdf.getOutline();
      const pages = await Promise.all(outline.map(async ({ dest }) => {
        if (!Array.isArray(dest)) throw new Error("Missing explicit destination");
        return (await pdf.getPageIndex(dest[0])) + 1;
      }));
      expect(pages).toEqual([1, 7, 2]);
      expect(outline[0].dest).toEqual([expect.anything(), { name: "XYZ" }, 528, 612, null]);
    } finally {
      await task.destroy();
    }
  });

  it("reparents overlapping links and redirects links and bookmarks by destination coordinates", async () => {
    const doc = await PDFDocument.create();
    const source = doc.addPage([600, 800]);
    const target = doc.addPage([600, 800]);
    const ctx = doc.context;
    const name = PDFName.of;
    const link = ctx.register(ctx.obj({
      Type: "Annot", Subtype: "Link", Rect: [290, 40, 310, 60], P: source.ref,
      Dest: [target.ref, "XYZ", 420, 120, null],
    }));
    source.node.set(name("Annots"), ctx.obj([link]));
    const bookmark = ctx.register(ctx.obj({
      A: { S: "GoTo", D: [target.ref, "FitR", 400, 600, 480, 700] },
    }));
    doc.catalog.set(name("Outlines"), ctx.obj({ First: bookmark, Last: bookmark, Count: 1 }));

    const out = await PDFDocument.load(await splitPdfColumns(await doc.save(), {
      columns: 2, rows: 2, overlapPt: 12,
    }));
    for (const i of [1, 3]) {
      const page = out.getPage(i);
      const annotation = page.node.Annots()!.lookup(0, PDFDict);
      expect(annotation.lookup(name("Dest"), PDFArray).get(0)).toEqual(out.getPage(7).ref);
      expect(annotation.get(name("P"))).toEqual(page.ref);
    }
    const action = out.catalog.lookup(name("Outlines"), PDFDict)
      .lookup(name("First"), PDFDict).lookup(name("A"), PDFDict);
    expect(action.lookup(name("D"), PDFArray).get(0)).toEqual(out.getPage(6).ref);
  });

  it.each([
    { rotation: 0, rtl: false, overlapPt: 0 },
    { rotation: 0, rtl: true, overlapPt: 12 },
    { rotation: 90, rtl: false, overlapPt: 0 },
    { rotation: 180, rtl: false, overlapPt: 0 },
    { rotation: 270, rtl: true, overlapPt: 0 },
  ])("assigns destinations on cuts to the visual right/bottom tile %o", async (opts) => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([600, 800]);
    page.setRotation(degrees(opts.rotation));
    const dest = (u: number, v: number) => {
      const [x, y] = computeTileBox(page.getCropBox(), opts.rotation, u, u, v, v);
      return [page.ref, "XYZ", x, y, null];
    };
    doc.catalog.set(PDFName.of("Dests"), doc.context.obj({
      column: dest(0.5, 0.25), row: dest(0.25, 0.5), both: dest(0.5, 0.5),
      before: dest(0.499, 0.499), after: dest(0.501, 0.501),
    }));
    const result = await PDFDocument.load(await splitPdfColumns(await doc.save(), {
      columns: 2, rows: 2, rtl: opts.rtl, overlapPt: opts.overlapPt,
    }));
    const dests = result.catalog.lookup(PDFName.of("Dests"), PDFDict);
    const left = opts.rtl ? 2 : 0;
    const right = opts.rtl ? 0 : 2;
    const expected = { column: right, row: left + 1, both: right + 1, before: left, after: right + 1 };
    for (const [key, index] of Object.entries(expected)) {
      expect(dests.lookup(PDFName.of(key), PDFArray).get(0), key).toEqual(result.getPage(index).ref);
    }
  });

  it.each([
    { rotation: 0, rtl: false },
    { rotation: 90, rtl: true },
    { rotation: 0, rtl: false, columnOrder: [1, 0] },
    { rotation: 90, rtl: false, tileOrder: [3, 1, 0, 2] },
  ])("resolves decimal cuts without moving adjacent destinations %o", async ({ rotation, rtl, columnOrder, tileOrder }) => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([800, 800]);
    page.setRotation(degrees(rotation));
    // Independent coordinates expose the rounding error in 0.55 * 800.
    const dest = (x: number, y: number) => [page.ref, "XYZ", x, y, null];
    const destinations = rotation === 0
      ? { before: dest(439.99, 360.01), cut: dest(440, 360), after: dest(440.01, 359.99) }
      : { before: dest(439.99, 439.99), cut: dest(440, 440), after: dest(440.01, 440.01) };
    doc.catalog.set(PDFName.of("Dests"), doc.context.obj(destinations));
    const data = await splitPdfColumns(await doc.save(), {
      colCuts: [0, 0.55, 1], rowCuts: [0, 0.55, 1], rtl, columnOrder, tileOrder,
    });
    const task = getDocument({ data });
    try {
      const pdf = await task.promise;
      const expected = tileOrder ? { before: 2, after: 0, cut: 0 } : rtl || columnOrder ? { before: 2, after: 1, cut: 1 } : { before: 0, after: 3, cut: 3 };
      for (const [key, index] of Object.entries(expected)) {
        const target = await pdf.getDestination(key);
        expect(await pdf.getPageIndex(target![0]), key).toBe(index);
      }
    } finally {
      await task.destroy();
    }
  });

  it("keeps physical overlap constant on both axes across mixed page units", async () => {
    const doc = await PDFDocument.create();
    doc.addPage([800, 600]);
    const scaled = doc.addPage([800, 600]);
    scaled.node.set(PDFName.of("UserUnit"), doc.context.obj(2));
    const rotated = doc.addPage([800, 600]);
    rotated.node.set(PDFName.of("UserUnit"), doc.context.obj(1.5));
    rotated.setRotation(degrees(90));
    const data = await splitPdfColumns(await doc.save(), { columns: 2, rows: 2, overlapPt: 12 });
    const task = getDocument({ data });
    try {
      const pdf = await task.promise;
      const viewport = async (n: number) => (await pdf.getPage(n)).getViewport({ scale: 1 });
      for (const [first, width, height] of [[1, 800, 600], [5, 1600, 1200], [9, 900, 1200]]) {
        const topLeft = await viewport(first);
        const bottomLeft = await viewport(first + 1);
        const topRight = await viewport(first + 2);
        expect(topLeft.width + topRight.width - width).toBeCloseTo(12, 8);
        expect(topLeft.height + bottomLeft.height - height).toBeCloseTo(12, 8);
      }
    } finally {
      await task.destroy();
    }
  });

  it("filters link annotations (Annots) to the tile containing each annotation's center", async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([900, 600]);
    const ctx = doc.context;
    const linkLeft = ctx.register(
      ctx.obj({
        Type: "Annot",
        Subtype: "Link",
        Rect: [50, 100, 150, 140], // center x=100 → col 0 (0..300)
      }),
    );
    const linkRight = ctx.register(
      ctx.obj({
        Type: "Annot",
        Subtype: "Link",
        Rect: [700, 100, 800, 140], // center x=750 → col 2 (600..900)
      }),
    );
    page.node.set(PDFName.of("Annots"), ctx.obj([linkLeft, linkRight]));

    const out = await splitPdfColumns(await doc.save(), { columns: 3, rows: 1 });
    const res = await PDFDocument.load(out);
    expect(res.getPage(0).node.Annots()?.size()).toBe(1);
    expect(res.getPage(1).node.Annots()?.size()).toBe(0);
    expect(res.getPage(2).node.Annots()?.size()).toBe(1);
  });
});

describe("detectColumnCuts", () => {
  const mkBlock = (x0: number, x1: number, nRows = 12): TextItem[] =>
    Array.from({ length: nRows }, (_, i) => ({
      x0,
      x1,
      y0: 60 + i * 16,
      y1: 72 + i * 16,
    }));

  it("detects 3-column gutters and content bounds", () => {
    const items = [...mkBlock(40, 260), ...mkBlock(300, 520), ...mkBlock(560, 780)];
    const res = detectColumnCuts(items, 820, 600);
    expect(res).not.toBeNull();
    expect(res!.detectedCols).toBe(3);
    expect(res!.colCuts).toHaveLength(4);
    expect(res!.colCuts[1] * 820).toBeCloseTo(280, -1);
    expect(res!.colCuts[2] * 820).toBeCloseTo(540, -1);
    expect(res!.colCuts[0]).toBeGreaterThan(0);
    expect(res!.colCuts[3]).toBeLessThan(1);
  });

  it("detects 4-column gutters even with a single-line header straddling across columns", () => {
    const header: TextItem[] = [{ x0: 40, x1: 960, y0: 24, y1: 38 }];
    const items = [
      ...header,
      ...mkBlock(40, 240, 20),
      ...mkBlock(280, 480, 20),
      ...mkBlock(520, 720, 20),
      ...mkBlock(760, 960, 20),
    ];
    const res = detectColumnCuts(items, 1000, 600, 4);
    expect(res).not.toBeNull();
    expect(res!.detectedCols).toBe(4);
    expect(res!.colCuts).toHaveLength(5);
  });

  it("returns null for single-column or empty pages", () => {
    expect(detectColumnCuts([], 600, 800)).toBeNull();
    expect(detectColumnCuts(mkBlock(60, 540), 600, 800)).toBeNull();
  });
});
