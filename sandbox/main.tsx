import { StrictMode, useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { createRoot } from "react-dom/client";
import { Button, ConfigProvider } from "antd";
import type { Locale as AntdLocale } from "antd/es/locale";
import { DownOutlined, GithubOutlined, GlobalOutlined } from "@ant-design/icons";
import { PdfToMobile } from "../src/ui/PdfToMobile.js";
import { type LocaleBundle } from "../src/ui/messages.js";
import {
  LOCALES,
  buildLocalePath,
  getLocaleMeta,
  loadAntdLocale,
  loadLocaleBundle,
  parseLocaleFromPath,
  type LocaleCode,
} from "../src/ui/localeRouting.js";
import { convertPdf, type ConvertPdfConfig } from "../src/engine/convertPdf.js";
import { opticalTheme } from "./theme.js";
import "./design.css";

// Injected at build time (see vite.config.ts).
declare const __REPO_URL__: string;
declare const __SITE_URL__: string;
declare const __ENGINE_BASE_URL__: string;

const { locale: initialLocale, basePath } = parseLocaleFromPath(
  location.pathname,
  document.querySelector('meta[name="rp-locale"]')?.getAttribute("content"),
);

// Resolve k2pdfopt.mjs relative to the deployment root (not the locale subpath like /ja/)
// or from an explicit CDN/origin override via VITE_ENGINE_BASE_URL.
const engineBaseUrl =
  typeof __ENGINE_BASE_URL__ === "string" && __ENGINE_BASE_URL__.trim()
    ? __ENGINE_BASE_URL__.trim()
    : new URL(basePath, location.origin).href;
const moduleUrl = new URL("k2pdfopt.mjs", engineBaseUrl).href;

const engineConfig: ConvertPdfConfig = {
  moduleUrl,
  createWorker: () =>
    new Worker(new URL("../src/engine/worker.ts", import.meta.url), { type: "module" }),
};

/** Sibling tools (the newzone.top family) — cross-links, opens in a new tab. */
const TOOLS = [
  { id: "aishort", href: "https://www.aishort.top" },
  { id: "prompt", href: "https://prompt.newzone.top" },
  { id: "toolbox", href: "https://tools.newzone.top" },
  { id: "talk", href: "https://talk.newzone.top" },
] as const;

function savePreferredLocale(code: LocaleCode) {
  try {
    localStorage.setItem("reflowpdf.lang", code);
  } catch {
    // Ignore storage failures in restricted browsing contexts.
  }
}

function BrandEmblem() {
  return (
    <svg className="rp-brand-mark" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="2" y="4" width="10" height="20" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
      <line x1="5" y1="9" x2="9" y2="9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="5" y1="13" x2="9" y2="13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="5" y1="17" x2="8" y2="17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="15" y="2" width="11" height="24" rx="3" fill="var(--lens-soft, #ebf3fc)" stroke="var(--lens, #1664c0)" strokeWidth="1.75" />
      <line x1="18" y1="8" x2="23" y2="8" stroke="var(--lens, #1664c0)" strokeWidth="2" strokeLinecap="round" />
      <line x1="18" y1="13" x2="23" y2="13" stroke="var(--lens, #1664c0)" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="18" y1="18" x2="21.5" y2="18" stroke="var(--lens, #1664c0)" strokeWidth="1.75" strokeLinecap="round" />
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
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langWrapRef = useRef<HTMLDivElement | null>(null);
  const reqIdRef = useRef(0);

  const meta = getLocaleMeta(lang);
  const { ui: messages, shell } = bundle;

  const applyLocale = useCallback(async (nextLang: LocaleCode, updateHistory: boolean) => {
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

    if (updateHistory) {
      const targetUrl = buildLocalePath(basePath, nextLang);
      if (location.pathname !== targetUrl) {
        history.pushState(null, "", targetUrl);
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const { locale } = parseLocaleFromPath(location.pathname);
      void applyLocale(locale, false);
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
      const suffix = meta.default ? "/" : `/${meta.code}/`;
      canonicalEl.setAttribute("href", `${siteOrigin}${suffix}`);
    }
  }, [meta, shell.pageTitle, shell.metaDescription]);

  useEffect(() => {
    if (!langMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (langWrapRef.current && !langWrapRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLangMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [langMenuOpen]);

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
              <i aria-hidden="true" />
              {shell.trust}
            </span>
            <div className="rp-lang-wrap" ref={langWrapRef}>
              <Button
                size="small"
                className="rp-lang-btn"
                icon={<GlobalOutlined />}
                aria-label={shell.langSwitcherAria}
                aria-haspopup="menu"
                aria-expanded={langMenuOpen}
                onClick={() => setLangMenuOpen((v) => !v)}
              >
                <span>{meta.nativeName}</span>
                <DownOutlined className="rp-lang-caret" />
              </Button>
              {langMenuOpen && (
                <ul className="rp-lang-menu" role="menu" aria-label={shell.langSwitcherAria}>
                  {LOCALES.map((item) => {
                    const href = buildLocalePath(basePath, item.code);
                    const isCurrent = item.code === lang;
                    return (
                      <li key={item.code} role="none">
                        <a
                          role="menuitem"
                          className={`rp-lang-item-link${isCurrent ? " is-active" : ""}`}
                          href={href}
                          hrefLang={item.hreflang}
                          lang={item.htmlLang}
                          dir={item.dir}
                          aria-current={isCurrent ? "page" : undefined}
                          onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                            e.preventDefault();
                            setLangMenuOpen(false);
                            if (!isCurrent) {
                              void applyLocale(item.code, true);
                            }
                          }}
                        >
                          <span>{item.nativeName}</span>
                          <span className="rp-lang-code">{item.hreflang}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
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
          <section className="rp-intro">
            <h1 className="rp-h1">{shell.h1}</h1>
            <p className="rp-lede">{shell.lede}</p>
          </section>

          <section className="rp-panelwrap">
            <PdfToMobile engineConfig={engineConfig} messages={messages} showHeader={false} />
          </section>

          <section className="rp-tools">
            <h2 className="rp-tools-head">{shell.toolsTitle}</h2>
            <div className="rp-tools-grid">
              {TOOLS.map((tool) => {
                const copy = shell.tools[tool.id];
                return (
                  <a className="rp-tool" href={tool.href} target="_blank" rel="noopener noreferrer" key={tool.href}>
                    <span className="rp-tool-name">
                      {copy.name}
                      <span className="rp-tool-arrow" aria-hidden="true">↗</span>
                    </span>
                    <span className="rp-tool-desc">{copy.desc}</span>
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
