import { describe, expect, it } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import { PDFDocument, PDFName, PDFString } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { htmlWriter, outlineHtml } from "./pdfToHtml.js";

describe("HTML export", () => {
  it("resolves nested named destinations and escapes PDF text without copying actions", async () => {
    const doc = await PDFDocument.create();
    const ctx = doc.context;
    doc.addPage();
    const page = doc.addPage();
    doc.catalog.set(PDFName.of("Dests"), ctx.obj({ chapter: [page.ref, "Fit"] }));
    const child = ctx.register(ctx.obj({ Title: PDFString.of("<b>&"), Dest: PDFString.of("chapter") }));
    const parent = ctx.register(ctx.obj({
      Title: PDFString.of("Part One"), First: child, Last: child, Count: 1,
      A: { S: "URI", URI: PDFString.of("https://example.com/") },
    }));
    doc.catalog.set(PDFName.of("Outlines"), ctx.obj({ First: parent, Last: parent, Count: 1 }));
    const task = getDocument({ data: await doc.save() });
    try {
      expect(await outlineHtml(await task.promise)).toBe(
        '<ul><li>Part One<ul><li><a href="#p2"><bdi>&lt;b&gt;&amp;</bdi> <span>2</span></a></li></ul></li></ul>',
      );
    } finally {
      await task.destroy();
    }
  });

  it("packages a self-contained index and ordered page assets without trusting filenames", async () => {
    const writer = htmlWriter({
      zip: true, bookmarks: false, format: "webp", width: 800, quality: 50,
    }, "</title><script>", "", "Contents");
    await writer.page(1, 1200, new Uint8Array([1, 2]).buffer);
    await writer.page(2, 600, new Uint8Array([3]).buffer);
    const blob = writer.finish();
    expect(blob.type).toBe("application/zip");
    const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
    expect(Object.keys(files)).toEqual(["images/1.webp", "images/2.webp", "index.html"]);
    expect([...files["images/1.webp"]]).toEqual([1, 2]);
    const html = strFromU8(files["index.html"]);
    expect(html).toContain("&lt;/title&gt;&lt;script&gt;");
    expect(html).not.toContain("<nav");
    expect(html).toContain('id="p2" width="800" height="600"');
    expect(html).toContain('src="images/2.webp"');
  });
});
