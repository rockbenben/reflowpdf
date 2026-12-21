import type { ReaderLanguage, ReaderLanguages } from "../engine/pdfToHtml.js";
import type { LocaleCode } from "./localeRouting.js";

declare const __READER_LANGUAGES__: ReadonlyArray<ReaderLanguage & { code: LocaleCode }>;

const options: ReaderLanguage[] = __READER_LANGUAGES__.map(({ lang, dir, name, labels }) => ({ lang, dir, name, labels }));
export function readerLanguages(initial: LocaleCode): ReaderLanguages {
  return { initial: __READER_LANGUAGES__.find(item => item.code === initial)?.lang ?? "en", options };
}
