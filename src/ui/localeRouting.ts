import type { Locale as AntdLocale } from "antd/es/locale";
import enUS from "antd/es/locale/en_US";
import manifest from "./locale-manifest.json";
import { enBundle, zhBundle, type LocaleBundle } from "./messages.js";

export type LocaleCode =
  | "en"
  | "zh"
  | "zh-hant"
  | "ja"
  | "ko"
  | "es"
  | "pt"
  | "fr"
  | "de"
  | "it"
  | "ru"
  | "ar"
  | "hi"
  | "id"
  | "th"
  | "tr"
  | "vi"
  | "bn"
  | "hu";

export interface LocaleMeta {
  code: LocaleCode;
  htmlLang: string;
  hreflang: string;
  ogLocale: string;
  antdLocale: string;
  dir: "ltr" | "rtl";
  nativeName: string;
  default?: boolean;
}

export const LOCALES: readonly LocaleMeta[] = manifest as readonly LocaleMeta[];
export const DEFAULT_LOCALE: LocaleCode = "en";
export const LOCALE_STORAGE_KEY = "ui-locale";

export const LOCALE_MAP: Record<LocaleCode, LocaleMeta> = Object.fromEntries(
  LOCALES.map((item) => [item.code, item]),
) as Record<LocaleCode, LocaleMeta>;

export function isSupportedLocale(value: string): value is LocaleCode {
  return Object.prototype.hasOwnProperty.call(LOCALE_MAP, value);
}

export function getLocaleMeta(code: LocaleCode): LocaleMeta {
  return LOCALE_MAP[code] ?? LOCALE_MAP[DEFAULT_LOCALE];
}

const TRADITIONAL_CHINESE_TAGS = new Set(["zh-tw", "zh-hk", "zh-mo", "zh-hant"]);

/**
 * Resolve the best supported locale from a prioritized list of BCP 47 language tags.
 * Falls back to DEFAULT_LOCALE ("en") when none match.
 */
export function resolveLocale(candidates: readonly string[]): LocaleCode {
  for (const raw of candidates) {
    const tag = raw.trim().toLowerCase().replace(/_/g, "-");
    if (!tag) continue;

    if (isSupportedLocale(tag)) return tag;
    if (TRADITIONAL_CHINESE_TAGS.has(tag) || tag.startsWith("zh-hant-")) return "zh-hant";
    if (tag === "zh-cn" || tag === "zh-sg" || tag === "zh-hans" || tag.startsWith("zh-hans-")) {
      return "zh";
    }
    if (tag === "in" || tag.startsWith("in-")) return "id";

    const primary = tag.split("-")[0];
    if (primary && isSupportedLocale(primary)) return primary;
  }
  return DEFAULT_LOCALE;
}

/**
 * Derive the current locale and deployment basePath from a URL pathname.
 * Supports both root deployments (`/en/`, `/ja/`) and subpath deployments (`/reflowpdf/en/`, `/reflowpdf/ja/`).
 */
export function parseLocaleFromPath(
  pathname: string,
  localeMetaAttr?: string | null,
): { locale: LocaleCode; basePath: string } {
  const cleanPath = (pathname || "/").replace(/index\.html?$/i, "");
  const normalized = cleanPath.startsWith("/") ? cleanPath : `/${cleanPath}`;
  const segments = normalized.split("/").filter(Boolean);

  if (segments.length > 0) {
    const last = segments[segments.length - 1];
    if (isSupportedLocale(last)) {
      const prefix = segments.slice(0, -1).join("/");
      return {
        locale: last,
        basePath: prefix ? `/${prefix}/` : "/",
      };
    }
  }

  const basePath = segments.length > 0 ? `/${segments.join("/")}/` : "/";
  const metaLocale = localeMetaAttr?.trim();
  if (metaLocale && isSupportedLocale(metaLocale)) {
    return { locale: metaLocale, basePath };
  }
  return { locale: DEFAULT_LOCALE, basePath };
}

/** Build the canonical relative pathname for a locale given a normalized basePath. */
export function buildLocalePath(basePath: string, locale: LocaleCode): string {
  const cleanBase = basePath.endsWith("/") ? basePath : `${basePath}/`;
  return `${cleanBase}${locale}/`;
}

export type SiblingToolId = "aishort" | "prompt" | "toolbox" | "talk";

/** Build the locale-aware URL for sibling tools in the newzone.top family. */
export function buildSiblingToolUrl(id: SiblingToolId, locale: LocaleCode): string {
  switch (id) {
    case "aishort":
      if (locale === "zh") return "https://www.aishort.top/";
      if (locale === "zh-hant") return "https://www.aishort.top/zh-Hant";
      if (locale === "id") return "https://www.aishort.top/ind";
      return `https://www.aishort.top/${locale}`;
    case "prompt":
      return `https://prompt.newzone.top/${locale}`;
    case "toolbox":
      return `https://tools.newzone.top/${locale}`;
    case "talk":
      return `https://talk.newzone.top/${locale}`;
  }
}

const BUNDLE_LOADERS: Record<LocaleCode, () => Promise<LocaleBundle>> = {
  en: async () => enBundle,
  zh: async () => zhBundle,
  "zh-hant": () => import("../locales/zh-hant.json").then((m) => m.default),
  ja: () => import("../locales/ja.json").then((m) => m.default),
  ko: () => import("../locales/ko.json").then((m) => m.default),
  es: () => import("../locales/es.json").then((m) => m.default),
  pt: () => import("../locales/pt.json").then((m) => m.default),
  fr: () => import("../locales/fr.json").then((m) => m.default),
  de: () => import("../locales/de.json").then((m) => m.default),
  it: () => import("../locales/it.json").then((m) => m.default),
  ru: () => import("../locales/ru.json").then((m) => m.default),
  ar: () => import("../locales/ar.json").then((m) => m.default),
  hi: () => import("../locales/hi.json").then((m) => m.default),
  id: () => import("../locales/id.json").then((m) => m.default),
  th: () => import("../locales/th.json").then((m) => m.default),
  tr: () => import("../locales/tr.json").then((m) => m.default),
  vi: () => import("../locales/vi.json").then((m) => m.default),
  bn: () => import("../locales/bn.json").then((m) => m.default),
  hu: () => import("../locales/hu.json").then((m) => m.default),
};

const ANTD_LOCALE_LOADERS: Record<Exclude<LocaleCode, "en">, () => Promise<{ default: AntdLocale }>> = {
  zh: () => import("antd/es/locale/zh_CN"),
  "zh-hant": () => import("antd/es/locale/zh_TW"),
  ja: () => import("antd/es/locale/ja_JP"),
  ko: () => import("antd/es/locale/ko_KR"),
  es: () => import("antd/es/locale/es_ES"),
  pt: () => import("antd/es/locale/pt_BR"),
  fr: () => import("antd/es/locale/fr_FR"),
  de: () => import("antd/es/locale/de_DE"),
  it: () => import("antd/es/locale/it_IT"),
  ru: () => import("antd/es/locale/ru_RU"),
  ar: () => import("antd/es/locale/ar_EG"),
  hi: () => import("antd/es/locale/hi_IN"),
  id: () => import("antd/es/locale/id_ID"),
  th: () => import("antd/es/locale/th_TH"),
  tr: () => import("antd/es/locale/tr_TR"),
  vi: () => import("antd/es/locale/vi_VN"),
  bn: () => import("antd/es/locale/bn_BD"),
  hu: () => import("antd/es/locale/hu_HU"),
};

export async function loadLocaleBundle(locale: LocaleCode): Promise<LocaleBundle> {
  const loader = BUNDLE_LOADERS[locale] ?? BUNDLE_LOADERS[DEFAULT_LOCALE];
  return loader();
}

export async function loadAntdLocale(locale: LocaleCode): Promise<AntdLocale> {
  if (locale === "en") return enUS;
  const loader = ANTD_LOCALE_LOADERS[locale];
  if (!loader) return enUS;
  const mod = await loader();
  return mod.default;
}
