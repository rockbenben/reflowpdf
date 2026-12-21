import { readFileSync } from "node:fs";

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));

// Give the exporter one small, lazy-loaded dictionary without loading whole site locale packs.
export function readerLocales() {
  return read("../src/ui/locale-manifest.json").map(({ code, htmlLang, dir, nativeName }) => {
    const { ui, shell } = read("../src/locales/" + code + ".json");
    const labels = {
      language: shell.langSwitcherAria, toc: ui.htmlToc, display: ui.htmlDisplay,
      original: ui.htmlDisplayOriginal, dark: ui.htmlDisplayDark, gray: ui.htmlDisplayGray,
      page: ui.htmlReaderPage, go: ui.htmlReaderGo, size: ui.htmlReaderSize,
      fit: ui.htmlReaderFit, actual: ui.htmlReaderActual,
    };
    if (Object.values(labels).some(value => typeof value !== "string" || !value.trim())) {
      throw new Error("Incomplete reader locale: " + code);
    }
    return { code, lang: htmlLang, dir, name: nativeName, labels };
  });
}
