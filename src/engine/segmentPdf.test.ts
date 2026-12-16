import { describe, it, expect } from "vitest";
import { extractDocText } from "./segmentPdf.js";

// Why this file exists: the SDD ledger carried a "wire standardFontDataUrl to a
// served URL; validate glyph widths" TODO, on the assumption that pdf.js needs
// the standard-14 font *program* to report correct text widths. It does not —
// pdf.js reports standard-14 advances from its own built-in metrics, so a PDF
// whose fonts are neither embedded nor given a /Widths array still yields exact
// box widths. `standardFontDataUrl` only supplies glyph outlines for rasterising,
// which this path never does.
//
// The assertions below pin that invariant, so a pdf.js upgrade that starts
// depending on the font program fails here instead of silently skewing the
// column geometry that segment.ts splits pages on.
//
// The environment is the point: this runs in Node, where no standard font
// program is reachable at all (no `standardFontDataUrl` is configured, and none
// is needed). The widths below are exact anyway — that is what proves the
// geometry does not depend on the font program.

/** Build a one-page PDF whose only font is `baseFont`, with no /Widths unless given. */
function buildPdf(opts: {
  baseFont: string;
  text: string;
  size?: number;
  widths?: number[];
}): Uint8Array {
  const { baseFont, text, size = 12, widths } = opts;
  const esc = (s: string) => s.replace(/([()\\])/g, "\\$1");
  const content = `BT /F1 ${size} Tf 72 700 Td (${esc(text)}) Tj ET\n`;
  const font =
    `<</Type/Font/Subtype/Type1/BaseFont/${baseFont}` +
    (widths ? `/FirstChar 72/LastChar 72/Widths[${widths.join(" ")}]` : "") +
    ">>";
  const objs = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "<</Type/Pages/Kids[3 0 R]/Count 1>>",
    "<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>",
    font,
    `<</Length ${content.length}>>\nstream\n${content}endstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const body of objs) {
    offsets.push(pdf.length);
    pdf += `${offsets.length} 0 obj\n${body}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) pdf += String(off).padStart(10, "0") + " 00000 n \n";
  pdf += `trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`;
  return new Uint8Array(Buffer.from(pdf, "latin1"));
}

/** Adobe AFM advances for the standard-14 fonts, at 12pt, for the string "Hello". */
const HELVETICA_HELLO = (722 + 556 + 222 + 222 + 556) * 12 / 1000; // 27.336
const TIMES_HELLO = (722 + 444 + 278 + 278 + 500) * 12 / 1000; // 26.664
const COURIER_HELLO = (600 * 5) * 12 / 1000; // 36

describe("extractDocText — standard-14 fonts that are not embedded", () => {
  it("reports Helvetica's built-in advances even with no font program available", async () => {
    const { pages } = await extractDocText(
      buildPdf({ baseFont: "Helvetica", text: "Hello" }),
    );
    expect(pages).toHaveLength(1);
    const items = pages[0].items;
    expect(items).toHaveLength(1);
    expect(items[0].str).toBe("Hello");
    expect(items[0].x0).toBeCloseTo(72, 6);
    expect(items[0].x1 - items[0].x0).toBeCloseTo(HELVETICA_HELLO, 6);
  });

  it("reports Times-Roman's built-in advances", async () => {
    const { pages } = await extractDocText(
      buildPdf({ baseFont: "Times-Roman", text: "Hello" }),
    );
    const items = pages[0].items;
    expect(items).toHaveLength(1);
    expect(items[0].x1 - items[0].x0).toBeCloseTo(TIMES_HELLO, 6);
  });

  it("reports Courier's fixed 600/1000 advance", async () => {
    const { pages } = await extractDocText(
      buildPdf({ baseFont: "Courier", text: "Hello" }),
    );
    const items = pages[0].items;
    expect(items).toHaveLength(1);
    expect(items[0].x1 - items[0].x0).toBeCloseTo(COURIER_HELLO, 6);
  });

  it("prefers the PDF's own /Widths over the built-in metrics", async () => {
    // Proves the built-in table is not what every case reports: when the PDF
    // states a width, that width wins — and when it does not, the standard-14
    // metric stands in. Both halves are needed for column geometry to be sane.
    const { pages } = await extractDocText(
      buildPdf({ baseFont: "Helvetica", text: "H", widths: [600] }),
    );
    const items = pages[0].items;
    expect(items).toHaveLength(1);
    expect(items[0].x1 - items[0].x0).toBeCloseTo(6 * 12 / 10, 6);
  });

  it("keeps the page box and the text box in the same units", async () => {
    const { pages } = await extractDocText(
      buildPdf({ baseFont: "Helvetica", text: "Hello" }),
    );
    const page = pages[0];
    expect(page.pageW).toBeCloseTo(612, 6);
    expect(page.pageH).toBeCloseTo(792, 6);
    const item = page.items[0];
    // The baseline sits where the content stream put it (700pt up from the
    // bottom of a 792pt page), and the box hangs above it.
    expect(item.y1).toBeCloseTo(792 - 700, 6);
    expect(item.y0).toBeCloseTo(792 - 700 - 12, 6);
  });
});
