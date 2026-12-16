export const LOCALE_STORAGE_KEY = "ui-locale";

// Keep this function self-contained. The static root page embeds it before Vite loads.
export function resolveLanguage<T extends string>(
  candidates: readonly string[],
  supported: readonly T[],
  fallback: T,
): T {
  for (const raw of candidates) {
    const tag = raw.trim().toLowerCase().replace(/_/g, "-");
    const [primary, variant] = tag.split("-");
    let code = primary;
    if (primary === "zh") {
      if (["hant", "tw", "hk", "mo"].includes(variant)) code = "zh-hant";
    } else if (primary === "in") {
      code = "id";
    }
    const match = supported.find((item) => item === tag || item === code);
    if (match) return match;
  }
  return fallback;
}
