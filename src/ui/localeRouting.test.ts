import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  LOCALES,
  buildLocalePath,
  buildSiblingToolUrl,
  loadAntdLocale,
  parseLocaleFromPath,
  resolveLocale,
} from "./localeRouting.js";
import { formatMessage } from "./messages.js";

function flattenStrings(obj: unknown, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof obj === "string") {
    out[prefix] = obj;
    return out;
  }
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => Object.assign(out, flattenStrings(v, `${prefix}[${i}]`)));
    return out;
  }
  if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj)) {
      Object.assign(out, flattenStrings(v, prefix ? `${prefix}.${k}` : k));
    }
  }
  return out;
}

function extractPlaceholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

describe("resolveLocale", () => {
  it("normalizes whitespace and separators without accepting unrelated prefixes", () => {
    expect(resolveLocale([" zho ", " ZH_HK_u_nu_hanidec "])).toBe("zh-hant");
    expect(resolveLocale([" IN_id "])).toBe("id");
  });

  it("maps Chinese regional and script variants to Simplified or Traditional", () => {
    expect(resolveLocale(["zh-TW"])).toBe("zh-hant");
    expect(resolveLocale(["zh-HK"])).toBe("zh-hant");
    expect(resolveLocale(["zh-MO"])).toBe("zh-hant");
    expect(resolveLocale(["zh-Hant"])).toBe("zh-hant");
    expect(resolveLocale(["zh-Hant-TW"])).toBe("zh-hant");
    expect(resolveLocale(["zh-CN"])).toBe("zh");
    expect(resolveLocale(["zh-SG"])).toBe("zh");
    expect(resolveLocale(["zh-Hans"])).toBe("zh");
    expect(resolveLocale(["zh"])).toBe("zh");
  });

  it("maps regional tags to supported base languages and falls back to en", () => {
    expect(resolveLocale(["de-AT"])).toBe("de");
    expect(resolveLocale(["pt-PT"])).toBe("pt");
    expect(resolveLocale(["es-MX"])).toBe("es");
    expect(resolveLocale(["ar-SA"])).toBe("ar");
    expect(resolveLocale(["hu-HU"])).toBe("hu");
    expect(resolveLocale(["hu"])).toBe("hu");
    expect(resolveLocale(["in-ID"])).toBe("id");
    expect(resolveLocale(["xx-YY", "ja-JP", "en-US"])).toBe("ja");
    expect(resolveLocale(["xx-YY"])).toBe("en");
    expect(resolveLocale([])).toBe("en");
  });
});

describe("parseLocaleFromPath & buildLocalePath", () => {
  it("parses root and subpath locale URLs accurately", () => {
    expect(parseLocaleFromPath("/")).toEqual({ locale: "en", basePath: "/" });
    expect(parseLocaleFromPath("/index.html")).toEqual({ locale: "en", basePath: "/" });
    expect(parseLocaleFromPath("/en/")).toEqual({ locale: "en", basePath: "/" });
    expect(parseLocaleFromPath("/en")).toEqual({ locale: "en", basePath: "/" });
    expect(parseLocaleFromPath("/zh/")).toEqual({ locale: "zh", basePath: "/" });
    expect(parseLocaleFromPath("/zh")).toEqual({ locale: "zh", basePath: "/" });
    expect(parseLocaleFromPath("/zh-hant/")).toEqual({ locale: "zh-hant", basePath: "/" });
    expect(parseLocaleFromPath("/hu/")).toEqual({ locale: "hu", basePath: "/" });

    expect(parseLocaleFromPath("/reflowpdf/")).toEqual({ locale: "en", basePath: "/reflowpdf/" });
    expect(parseLocaleFromPath("/reflowpdf/en/")).toEqual({ locale: "en", basePath: "/reflowpdf/" });
    expect(parseLocaleFromPath("/reflowpdf/en")).toEqual({ locale: "en", basePath: "/reflowpdf/" });
    expect(parseLocaleFromPath("/reflowpdf/ja/")).toEqual({ locale: "ja", basePath: "/reflowpdf/" });
    expect(parseLocaleFromPath("/reflowpdf/ja")).toEqual({ locale: "ja", basePath: "/reflowpdf/" });
    expect(parseLocaleFromPath("/reflowpdf/index.html", "fr")).toEqual({
      locale: "fr",
      basePath: "/reflowpdf/",
    });
  });

  it("builds canonical full-prefix paths for all locales including default", () => {
    expect(buildLocalePath("/", "en")).toBe("/en/");
    expect(buildLocalePath("/", "ar")).toBe("/ar/");
    expect(buildLocalePath("/", "hu")).toBe("/hu/");
    expect(buildLocalePath("/reflowpdf/", "en")).toBe("/reflowpdf/en/");
    expect(buildLocalePath("/reflowpdf/", "zh-hant")).toBe("/reflowpdf/zh-hant/");
  });
});

describe("buildSiblingToolUrl", () => {
  it("builds locale-aware cross-links matching the newzone.top family", () => {
    expect(buildSiblingToolUrl("toolbox", "en")).toBe("https://tools.newzone.top/en");
    expect(buildSiblingToolUrl("prompt", "hu")).toBe("https://prompt.newzone.top/hu");
    expect(buildSiblingToolUrl("talk", "zh-hant")).toBe("https://talk.newzone.top/zh-hant");

    expect(buildSiblingToolUrl("aishort", "zh")).toBe("https://www.aishort.top/");
    expect(buildSiblingToolUrl("aishort", "zh-hant")).toBe("https://www.aishort.top/zh-Hant");
    expect(buildSiblingToolUrl("aishort", "id")).toBe("https://www.aishort.top/ind");
    expect(buildSiblingToolUrl("aishort", "en")).toBe("https://www.aishort.top/en");
    expect(buildSiblingToolUrl("aishort", "hu")).toBe("https://www.aishort.top/hu");
  });
});

describe("formatMessage", () => {
  it("interpolates placeholders and preserves unmatched tokens", () => {
    expect(formatMessage("Converting {pct}%", { pct: 42 })).toBe("Converting 42%");
    expect(formatMessage("{loaded} / {total}", { loaded: "5.0 MB", total: "26.0 MB" })).toBe(
      "5.0 MB / 26.0 MB",
    );
    expect(formatMessage("Scale {scale}× {unknown}", { scale: "1.2" })).toBe("Scale 1.2× {unknown}");
  });
});

describe("19 locale bundles", () => {
  it("loads the matching Ant Design locale for each language", async () => {
    for (const meta of LOCALES) {
      const pack = await loadAntdLocale(meta.code);
      expect(pack.locale, meta.code).toBe(meta.code === "bn" ? "bn-bd" : meta.htmlLang.toLowerCase());
    }
  });

  it("keeps regional metadata aligned with web-tools", () => {
    expect(LOCALES.find(({ code }) => code === "ar")).toMatchObject({
      ogLocale: "ar_SA", dir: "rtl", antdLocale: "ar_EG",
    });
  });

  const localesDir = path.resolve(process.cwd(), "src/locales");
  const enJson = JSON.parse(readFileSync(path.join(localesDir, "en.json"), "utf8"));
  const enFlat = flattenStrings(enJson);
  const enKeys = Object.keys(enFlat).sort();

  it("covers all 19 locales with identical keys, non-empty values, and matching placeholders", () => {
    expect(LOCALES).toHaveLength(19);
    const seenTitles = new Set<string>();

    for (const meta of LOCALES) {
      const bundle = JSON.parse(readFileSync(path.join(localesDir, `${meta.code}.json`), "utf8"));
      const flat = flattenStrings(bundle);
      expect(Object.keys(flat).sort()).toEqual(enKeys);

      for (const key of enKeys) {
        expect(flat[key].trim().length, `${meta.code}:${key}`).toBeGreaterThan(0);
        expect(extractPlaceholders(flat[key]), `${meta.code}:${key}`).toEqual(
          extractPlaceholders(enFlat[key]),
        );
      }

      expect(seenTitles.has(bundle.shell.pageTitle), meta.code).toBe(false);
      seenTitles.add(bundle.shell.pageTitle);
    }
  });

  it("uses distinct Simplified and Traditional Chinese terminology", () => {
    const zhJson = JSON.parse(readFileSync(path.join(localesDir, "zh.json"), "utf8"));
    const zhHantJson = JSON.parse(readFileSync(path.join(localesDir, "zh-hant.json"), "utf8"));
    expect(zhJson.ui.dragHint).not.toBe(zhHantJson.ui.dragHint);
    expect(zhJson.ui.engineReadyFromCache).not.toBe(zhHantJson.ui.engineReadyFromCache);
    expect(zhJson.shell.pageTitle).not.toBe(zhHantJson.shell.pageTitle);
  });
});
