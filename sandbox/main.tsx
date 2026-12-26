import { StrictMode, useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ConfigProvider } from "antd";
import type { Locale as AntdLocale } from "antd/es/locale";
import { GithubOutlined, SafetyCertificateOutlined } from "@ant-design/icons";
import { LanguageSelector } from "../src/ui/LanguageSelector.js";
import { PdfToMobile } from "../src/ui/PdfToMobile.js";
import { type LocaleBundle } from "../src/ui/messages.js";
import {
  LOCALE_STORAGE_KEY,
  buildSiblingToolUrl,
  getLocaleMeta,
  loadAntdLocale,
  loadLocaleBundle,
  parseLocaleFromPath,
  type LocaleCode,
  type SiblingToolId,
} from "../src/ui/localeRouting.js";
import { convertPdf, type ConvertPdfConfig } from "../src/engine/convertPdf.js";
import { opticalTheme } from "./theme.js";
import "./design.css";

// Injected at build time (see vite.config.ts).
declare const __REPO_URL__: string;
declare const __SITE_URL__: string;
declare const __ENGINE_BASE_URL__: string;
declare const __ENGINE_MODULE_FILE__: string;

const { locale: initialLocale, basePath } = parseLocaleFromPath(
  location.pathname,
  document.querySelector('meta[name="rp-locale"]')?.getAttribute("content"),
);

// Resolve the engine module relative to the deployment root (not the locale subpath like /ja/)
// or from an explicit CDN/origin override via VITE_ENGINE_BASE_URL.
const engineBaseUrl =
  typeof __ENGINE_BASE_URL__ === "string" && __ENGINE_BASE_URL__.trim()
    ? __ENGINE_BASE_URL__.trim()
    : new URL(basePath, location.origin).href;
const moduleUrl = new URL(__ENGINE_MODULE_FILE__, engineBaseUrl).href;

const engineConfig: ConvertPdfConfig = {
  moduleUrl,
  createWorker: () =>
    new Worker(new URL("../src/engine/worker.ts", import.meta.url), { type: "module" }),
};

/** Sibling tools (the newzone.top family) — cross-links, opens in a new tab. */
const TOOL_IDS: readonly SiblingToolId[] = ["aishort", "prompt", "toolbox", "talk"];

function savePreferredLocale(code: LocaleCode) {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, code);
  } catch {
    // Ignore storage failures in restricted browsing contexts.
  }
}

function BrandEmblem() {
  return (
    <svg className="rp-brand-mark" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M2 7.5Q10 6 17 11v21Q10 27 2 28.5zM34 7.5Q26 6 19 11v21q7-5 15-3.5z" fill="currentColor" />
      <path d="M8 3q6 0 10 3.5Q22 3 28 3v2q-6 .5-10 4-4-3.5-10-4z" fill="currentColor" />
      <path d="M6.5 14q3-.2 6 1.4m-6 4.2q3-.2 6 1.4m11-5.6q3-1.6 6-1.4m-6 7q3-1.6 6-1.4" stroke="white" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

interface AppProps {
  initialBundle: LocaleBundle;
  initialAntdLocale: AntdLocale;
}

function App({ initialBundle, initialAntdLocale }: AppProps) {
  const [lang, setLang] = useState<LocaleCode>(initialLocale);
  const [bundle, setBundle] = useState<LocaleBundle>(initialBundle);
  const [antdLocale, setAntdLocale] = useState<AntdLocale>(initialAntdLocale);
  const reqIdRef = useRef(0);

  const meta = getLocaleMeta(lang);
  const { ui: messages, shell } = bundle;

  const applyLocale = useCallback(async (nextLang: LocaleCode, targetUrl?: string) => {
    const reqId = ++reqIdRef.current;
    const [nextBundle, nextAntd] = await Promise.all([
      loadLocaleBundle(nextLang),
      loadAntdLocale(nextLang),
    ]);
    if (reqId !== reqIdRef.current) return;

    setLang(nextLang);
    setBundle(nextBundle);
    setAntdLocale(nextAntd);
    savePreferredLocale(nextLang);

    if (targetUrl && targetUrl !== location.pathname + location.search + location.hash) {
      history.pushState(null, "", targetUrl);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const { locale } = parseLocaleFromPath(location.pathname);
      void applyLocale(locale);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [applyLocale]);

  useEffect(() => {
    document.documentElement.lang = meta.htmlLang;
    document.documentElement.dir = meta.dir;
    document.title = shell.pageTitle;

    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute("content", shell.metaDescription);

    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      const siteOrigin = __SITE_URL__.replace(/\/+$/, "");
      canonicalEl.setAttribute("href", `${siteOrigin}/${meta.code}/`);
    }
  }, [meta, shell.pageTitle, shell.metaDescription]);

  return (
    <ConfigProvider theme={opticalTheme} locale={antdLocale} direction={meta.dir}>
      <div className="rp" dir={meta.dir}>
        <header className="rp-top">
          <div className="rp-brand">
            <BrandEmblem />
            <span>ReflowPDF</span>
          </div>
          <div className="rp-top-right">
            <span className="rp-trust-pill">
              <SafetyCertificateOutlined aria-hidden="true" />
              {shell.trust}
            </span>
            <LanguageSelector
              currentLocale={lang}
              basePath={basePath}
              labels={{
                selectLanguage: shell.langSwitcherAria,
                searchLanguage: shell.langSearchPlaceholder,
                noMatch: shell.langNoMatch,
              }}
              onSelect={applyLocale}
            />
            <a
              className="rp-gh-link"
              href={__REPO_URL__}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={shell.githubAria}
            >
              <GithubOutlined />
            </a>
          </div>
        </header>

        <main>
          <PdfToMobile
            engineConfig={engineConfig}
            messages={messages}
            locale={lang}
            showHeader={false}
            uploadTitle={shell.h1}
          />

          <section className="rp-tools">
            <h2 className="rp-tools-head">{shell.toolsTitle}</h2>
            <div className="rp-tools-grid">
              {TOOL_IDS.map((id) => {
                const copy = shell.tools[id];
                const href = buildSiblingToolUrl(id, lang);
                return (
                  <a className="rp-tool" title={copy.desc} href={href} target="_blank" rel="noopener noreferrer" key={id}>
                    {copy.name}
                    <span className="rp-tool-arrow" aria-hidden="true">↗</span>
                  </a>
                );
              })}
            </div>
          </section>
        </main>

        <footer className="rp-footer">
          <a href={__REPO_URL__} target="_blank" rel="noopener noreferrer">
            GitHub · {__REPO_URL__.replace("https://github.com/", "")}
          </a>
          <span>{messages.footerNote}</span>
        </footer>
      </div>
    </ConfigProvider>
  );
}

/** A minimal valid one-page text PDF, for the headless browser self-test. */
function tinyPdf(): Uint8Array {
  const content = "BT /F1 14 Tf 72 720 Td (Hello mobile browser selftest.) Tj ET";
  const objs = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "<</Type/Pages/Kids[3 0 R]/Count 1>>",
    "<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>",
    "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>",
    `<</Length ${content.length}>>\nstream\n${content}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const off: number[] = [];
  objs.forEach((o, i) => { off[i] = pdf.length; pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  off.forEach((n) => (pdf += String(n).padStart(10, "0") + " 00000 n \n"));
  pdf += `trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  return new Uint8Array([...pdf].map((c) => c.charCodeAt(0)));
}

async function selfTest() {
  const el = document.getElementById("root")!;
  el.textContent = "SELFTEST: running…";
  try {
    const out = await convertPdf(tinyPdf(), { device: "phone" }, engineConfig);
    const magic = String.fromCharCode(...out.subarray(0, 5));
    const ok = magic === "%PDF-" && out.length > 200;
    el.textContent = `SELFTEST: ${ok ? "PASS" : "FAIL"} size=${out.length} magic=${magic}`;
    document.title = ok ? "SELFTEST-PASS" : "SELFTEST-FAIL";
  } catch (e) {
    el.textContent = `SELFTEST: ERROR ${e instanceof Error ? e.message : e}`;
    document.title = "SELFTEST-FAIL";
  }
}

async function mountApp() {
  const [initialBundle, initialAntdLocale] = await Promise.all([
    loadLocaleBundle(initialLocale),
    loadAntdLocale(initialLocale),
  ]);
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App initialBundle={initialBundle} initialAntdLocale={initialAntdLocale} />
    </StrictMode>,
  );
}

if (new URLSearchParams(location.search).has("selftest")) {
  void selfTest();
} else {
  void mountApp();
}
