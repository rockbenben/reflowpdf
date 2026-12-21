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
  runInNewContext(script, { document: doc });
  select.value = "ar";
  select.dispatchEvent(new Event("change"));
  expect(doc.documentElement.dir).toBe("rtl");
  expect(doc.documentElement.lang).toBe("ar");
  expect(doc.querySelector('[data-reader-text="display"]')!.textContent).toBe("العرض");
  expect(doc.querySelector("#toc")!.getAttribute("aria-label")).toBe(languages.options.find(item => item.lang === "ar")!.labels.toc);
  expect(doc.title).toBe("Original PDF title");
  expect(doc.querySelector("bdi")!.textContent).toBe("Original bookmark");
  expect(doc.querySelector("img")!.getAttribute("src")).toBe("images/1.webp");
  select.value = "ja";
  select.dispatchEvent(new Event("change"));
  expect(doc.documentElement.dir).toBe("ltr");
  expect(doc.querySelector('[data-reader-text="display"]')!.textContent).toBe("表示");
});
