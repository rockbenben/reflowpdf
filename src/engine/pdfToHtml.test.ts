import { createHash } from "node:crypto";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import { PDFDocument, PDFName, PDFString } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { countHtmlPages } from "./htmlPageRange.js";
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
      expect(await outlineHtml(await task.promise, page => page === 2 ? 1 : undefined)).toContain('href="#p1"');
      expect(await outlineHtml(await task.promise, () => undefined)).toBe("");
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

  it.each([false, true])("exports safe display controls without changing image bytes (zip=%s)", async zip => {
    // The inline writer normally runs in a browser; use a FileReader for Node's Blob.
    const reader = class {
      result = "";
      onload: () => void = () => {};
      readAsDataURL(blob: Blob) {
        void blob.arrayBuffer().then(bytes => {
          this.result = "data:" + blob.type + ";base64," + Buffer.from(bytes).toString("base64");
          this.onload();
        });
      }
    };
    vi.stubGlobal("FileReader", reader);
    try {
      const writer = htmlWriter({ zip, bookmarks: false, format: "jpeg", width: 800, quality: 50 },
        "Sample", "", "Contents", { label: '<img onerror="bad()">', original: "Original", dark: "Dark", grayscale: "Gray" });
      await writer.page(1, 600, new Uint8Array([12, 34, 56]).buffer);
      const blob = writer.finish();
      const files = zip ? unzipSync(new Uint8Array(await blob.arrayBuffer())) : null;
      const markup = files ? strFromU8(files["index.html"]) : await blob.text();
      expect(markup).toContain('<legend class="reader-group-heading">&lt;img onerror=&quot;bad()&quot;&gt;</legend>');
      const modes = [...markup.matchAll(/<input type="radio" name="display-mode" value="([^"]+)"(?: checked)?>/g)].map(([, value]) => value);
      expect(modes).toEqual(["original", "dark", "gray"]);
      expect(markup.match(/<input[^>]+ checked>/g)).toEqual(['<input type="radio" name="display-mode" value="original" checked>']);
      expect(markup.match(/<img /g)).toHaveLength(1);
      if (files) {
        expect(markup).toContain('src="images/1.jpeg"');
        expect([...files["images/1.jpeg"]]).toEqual([12, 34, 56]);
      } else {
        expect(markup).toContain('src="data:image/jpeg;base64,DCI4"');
      }
      const scripts = [...markup.matchAll(/<script>([^<]*)<\/script>/g)];
      expect(scripts).toHaveLength(1);
      const script = scripts[0][1];
      const hash = createHash("sha256").update(script).digest("base64");
      expect(markup).toContain("default-src 'none'; img-src 'self' data: file:; style-src 'unsafe-inline'; script-src 'sha256-" + hash + "'");

      let onChange: (event: { target: unknown }) => void = () => {};
      // Native radios enforce a single checked value; model only that behavior here.
      let selected = modes[0];
      const radios = modes.map(value => ({
        value, get checked() { return selected === value; },
        set checked(checked: boolean) { if (checked) selected = value; },
      }));
      const group = {
        querySelectorAll: () => radios,
        addEventListener: (_event: string, callback: typeof onChange) => { onChange = callback; },
      };
      const document = { getElementById: (id: string) => id === "display-mode" ? group : null };
      const unavailable = () => { throw new Error("No local storage"); };
      expect(() => runInNewContext(script, { document, get localStorage() { return unavailable(); } })).not.toThrow();
      expect(selected).toBe("original");
      radios[1].checked = true;
      expect(() => onChange({ target: radios[1] })).not.toThrow();

      const storage = new Map([["reflowpdf-reader-display", "invalid"]]);
      const localStorage = { getItem: storage.get.bind(storage), setItem: storage.set.bind(storage) };
      radios[0].checked = true;
      runInNewContext(script, { document, localStorage });
      expect(selected).toBe("original");
      onChange({ target: radios[2] });
      expect(storage.get("reflowpdf-reader-display")).toBe("invalid");
      radios[2].checked = true;
      onChange({ target: radios[2] });
      expect(storage.get("reflowpdf-reader-display")).toBe("gray");
      radios[0].checked = true;
      runInNewContext(script, { document, localStorage });
      expect(selected).toBe("gray");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("ships the bounds, size choices and CSP-approved navigation with an offline book", async () => {
    const writer = htmlWriter({
      zip: true, bookmarks: false, format: "webp", width: 800, quality: 50,
    }, "Book", "", "Contents", undefined, { pageCount: 1408, id: '"book<' });
    await writer.page(1, 600, new Uint8Array([1]).buffer);
    const html = strFromU8(unzipSync(new Uint8Array(await writer.finish().arrayBuffer()))["index.html"]);
    expect(html).toContain('data-book="&quot;book&lt;"');
    expect(html).toContain('min="1" max="1408"');
    expect(html).toContain('name="reader-size" value="fit" checked');
    expect(html).toContain('name="reader-size" value="actual"');
    expect(html.match(/class="reader-group-heading"/g)).toHaveLength(3);
    expect(html).toContain('<legend class="reader-group-heading">Display</legend>');
    expect(html).toContain('<legend class="reader-group-heading">Page size</legend>');
    expect(html).toContain('<label class="reader-group-heading" for="reader-page">Page</label>');
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    expect(scripts).toHaveLength(2);
    expect(scripts[1].index).toBeGreaterThan(html.indexOf("</main>"));
    for (const [, script] of scripts) {
      expect(html).toContain("'sha256-" + createHash("sha256").update(script).digest("base64") + "'");
    }
    expect(html).not.toMatch(/script-src [^"]*unsafe-inline/);
  });

  it("counts unique pages across overlapping and huge ranges without expanding them", () => {
    expect(countHtmlPages("")).toBeNull();
    expect(countHtmlPages("   ")).toBeNull();
    expect(countHtmlPages("20-10")).toBeNull();
    expect(countHtmlPages("1,,2")).toBeNull();
    expect(countHtmlPages("10–20, 15-22, 25")).toBe(14);
    expect(countHtmlPages("1-3, 4-5")).toBe(5);
    expect(countHtmlPages("1-10000000")).toBe(10_000_000);
  });

  it("keeps narrow bookmarks inline until the reader enables the drawer", async () => {
    const writer = htmlWriter({
      zip: true, bookmarks: true, format: "webp", width: 800, quality: 50,
    }, "Book", '<ul><li><a href="#p1"><bdi>Intro</bdi> <span>1</span></a></li></ul>', "Contents", undefined, { pageCount: 3, id: "tocbook" });
    await writer.page(1, 600, new Uint8Array([1]).buffer);
    const html = strFromU8(unzipSync(new Uint8Array(await writer.finish().arrayBuffer()))["index.html"]);
    expect(html).toContain('<body id="reader-top" class="has-toc"');
    expect(html).toContain("html.drawer-ready body #toc{position:fixed");
    expect(html).not.toContain('<html class="drawer-ready"');
    expect(html).toContain('<label class="toc-toggle"><input type="checkbox" id="toc-open">');
    expect(html).not.toContain('id="toc-open" checked');
    expect(html).toContain('<label class="toc-wide-toggle"><input type="checkbox" id="toc-collapse">');
    expect(html).not.toContain('id="toc-collapse" checked');
    expect(html).toContain('<label id="toc-backdrop" class="toc-backdrop" for="toc-open" aria-hidden="true"></label>');
    expect(html).toContain('<nav id="toc" aria-label="Contents"><div class="toc-head"><strong>Contents</strong><label class="toc-close" for="toc-open" aria-label="×">×</label></div><ul>');
    expect(html).toContain('<a class="top" href="#reader-top" aria-label="Page 1">↑</a>');
    expect(html.match(/class="reader-group-heading"/g)).toHaveLength(3);
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    expect(scripts).toHaveLength(2);
    for (const [, script] of scripts) {
      expect(html).toContain("'sha256-" + createHash("sha256").update(script).digest("base64") + "'");
    }
  });
});
