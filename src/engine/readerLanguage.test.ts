// @vitest-environment jsdom
import { createHash } from "node:crypto";
import { strFromU8, unzipSync } from "fflate";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";
import { readerLanguages } from "../ui/readerLanguages.js";
import { htmlWriter } from "./pdfToHtml.js";

it("switches an exported reader between 19 locales without touching the PDF or issuing requests", async () => {
  const languages = await readerLanguages("en");
  expect(languages.options).toHaveLength(19);
  for (const lang of languages.options) expect(Object.values(lang.labels).every(Boolean)).toBe(true);
  const writer = htmlWriter({ format: "webp", width: 800, quality: 50, zip: true, bookmarks: true },
    "Original PDF title", '<ul><li><a href="#p1"><bdi>Original bookmark</bdi></a></li></ul>',
    "Contents", undefined, { pageCount: 1, id: "book" }, languages);
  await writer.page(1, 600, new Uint8Array([1]).buffer);
  const markup = strFromU8(unzipSync(new Uint8Array(await writer.finish().arrayBuffer()))["index.html"]);
  const doc = new DOMParser().parseFromString(markup, "text/html");
  const select = doc.querySelector<HTMLSelectElement>("#reader-language")!;
  expect(doc.documentElement.lang).toBe("en");
  expect(select.value).toBe("en");
  const script = [...doc.scripts].find(item => item.text.includes("readerLanguages"))!.text;
  expect(doc.querySelector('meta[http-equiv="Content-Security-Policy"]')!.getAttribute("content"))
    .toContain("sha256-" + createHash("sha256").update(script).digest("base64"));
  expect(markup.indexOf(script)).toBeGreaterThan(markup.indexOf('class="top"'));
  expect(markup.indexOf(script)).toBeLessThan(markup.indexOf('<main id="reader-pages">'));
  runInNewContext(script, { document: doc });
  select.value = "ar";
  select.dispatchEvent(new Event("change"));
  expect(doc.documentElement.dir).toBe("rtl");
  expect(doc.documentElement.lang).toBe("ar");
  expect(doc.querySelector('[data-reader-text="display"]')!.textContent).toBe("العرض");
  const arLabels = languages.options.find(item => item.lang === "ar")!.labels;
  expect(doc.querySelector("#toc")!.getAttribute("aria-label")).toBe(arLabels.toc);
  expect(doc.querySelector('[data-reader-title="dark"]')!.getAttribute("title")).toBe(arLabels.dark);
  expect(doc.querySelector('[data-reader-title="fit"]')!.getAttribute("title")).toBe(arLabels.fit);
  expect(doc.querySelector('[data-reader-title="go"]')!.getAttribute("title")).toBe(arLabels.go);
  expect(doc.querySelector('[data-reader-title="toc"]')!.getAttribute("title")).toBe(arLabels.toc);
  expect(select.getAttribute("title")).toBe(arLabels.language);
  expect(doc.title).toBe("Original PDF title");
  expect(doc.querySelector("bdi")!.textContent).toBe("Original bookmark");
  expect(doc.querySelector("img")!.getAttribute("src")).toBe("images/1.webp");
  select.value = "ja";
  select.dispatchEvent(new Event("change"));
  expect(doc.documentElement.dir).toBe("ltr");
  expect(doc.querySelector('[data-reader-text="display"]')!.textContent).toBe("表示");
  expect(doc.querySelector('[data-reader-title="dark"]')!.getAttribute("title")).toBe(
    languages.options.find(item => item.lang === "ja")!.labels.dark,
  );

  // Saves and restores the selected language when localStorage is available, updating TOC, tooltips & back-to-top immediately.
  const store = new Map<string, string>();
  const localStorage = { getItem: store.get.bind(store), setItem: store.set.bind(store) };
  const docA = new DOMParser().parseFromString(markup, "text/html");
  const selectA = docA.querySelector<HTMLSelectElement>("#reader-language")!;
  runInNewContext(script, { document: docA, localStorage });
  selectA.value = "ar";
  selectA.dispatchEvent(new Event("change"));
  expect(store.get("reflowpdf-reader-language")).toBe("ar");

  const docB = new DOMParser().parseFromString(markup, "text/html");
  runInNewContext(script, { document: docB, localStorage });
  expect(docB.documentElement.lang).toBe("ar");
  expect(docB.documentElement.dir).toBe("rtl");
  expect(docB.querySelector<HTMLSelectElement>("#reader-language")!.value).toBe("ar");
  expect(docB.querySelector("#toc")!.getAttribute("aria-label")).toBe(arLabels.toc);
  expect(docB.querySelector(".top")!.getAttribute("aria-label")).toBe(arLabels.page + " 1");
  expect(docB.querySelector('[data-reader-title="gray"]')!.getAttribute("title")).toBe(arLabels.gray);
});
