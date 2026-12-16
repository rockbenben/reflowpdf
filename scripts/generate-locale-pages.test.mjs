// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import locales from "../src/ui/locale-manifest.json";
import { renderHtml, renderRootRedirectHtml, renderSitemap } from "./generate-locale-pages.mjs";

const primary = locales.find((item) => item.default);
const bundle = (code) => JSON.parse(readFileSync(`src/locales/${code}.json`, "utf8"));
const parse = (text, type = "text/html") => new DOMParser().parseFromString(text, type);

describe("generated root redirect", () => {
  const root = parse(renderRootRedirectHtml(primary, bundle(primary.code), locales));
  const script = root.querySelector("script").textContent;

  it.each([
    ["hu", ["ja"], "hu"],
    ["en", ["zh-CN"], "en"],
    ["obsolete", ["  IN_id "], "id"],
    [null, ["zho", " ZH_HK_u_nu_hanidec "], "zh-hant"],
    [null, ["xx", "pt-BR"], "pt"],
    [null, ["xx"], "en"],
    [null, [], "fr"],
  ])("routes preference %j and languages %j to %s", (saved, languages, expected) => {
    const replace = vi.fn();
    runInNewContext(script, {
      localStorage: { getItem: (key) => key === "ui-locale" ? saved : null },
      navigator: { languages, language: "fr-FR" },
      location: { pathname: "/pdf/index.html", search: "?a=1", hash: "#top", replace },
    });
    expect(replace).toHaveBeenCalledExactlyOnceWith(`/pdf/${expected}/?a=1#top`);
  });

  it("handles denied storage and retains the no-script fallback", () => {
    const replace = vi.fn();
    runInNewContext(script, {
      localStorage: { getItem() { throw new Error("blocked"); } },
      navigator: { language: "zh_TW" },
      location: { pathname: "/", search: "", hash: "", replace },
    });
    expect(replace).toHaveBeenCalledExactlyOnceWith("/zh-hant/");
    expect(root.querySelector('meta[http-equiv="refresh"]').content).toBe("0;url=./en/");
  });
});

it("publishes matching canonical URLs and alternate languages in every page and sitemap entry", () => {
  const site = (process.env.SITE_URL || "https://pdf.newzone.top").replace(/\/+$/, "");
  const url = (item) => `${site}/${item.code}/`;
  const expected = locales.map((item) => [item.hreflang, url(item)]);
  expected.push(["x-default", url(primary)]);
  const alternates = (node) => Array.from(node.querySelectorAll('[rel="alternate"]'),
    (link) => [link.getAttribute("hreflang"), link.getAttribute("href")]);
  const sitemap = parse(renderSitemap(locales, primary), "application/xml");
  const entries = Array.from(sitemap.querySelectorAll("url"));
  expect(entries).toHaveLength(19);
  for (const item of locales) {
    const entry = entries.find((node) => node.querySelector("loc").textContent === url(item));
    expect(alternates(entry)).toEqual(expected);
    const page = parse(renderHtml(item, bundle(item.code), locales, primary, []));
    expect(page.documentElement.lang).toBe(item.htmlLang);
    expect(page.documentElement.dir).toBe(item.dir);
    expect(page.querySelector('link[rel="canonical"]').href).toBe(url(item));
    expect(page.querySelector('meta[property="og:locale"]').content).toBe(item.ogLocale);
    expect(alternates(page.head)).toEqual(expected);
  }
});
