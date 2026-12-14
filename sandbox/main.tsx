import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ConfigProvider, Segmented } from "antd";
import { GithubOutlined } from "@ant-design/icons";
import { PdfToMobile } from "../src/ui/PdfToMobile.js";
import { zh, en } from "../src/ui/messages.js";
import { convertPdf, type ConvertPdfConfig } from "../src/engine/convertPdf.js";
import { opticalTheme } from "./theme.js";
import "./design.css";

// Injected at build time from GITHUB_REPOSITORY (see vite.config.ts).
declare const __REPO_URL__: string;

// Resolve the engine glue relative to the current page so it works both at the
// site root (local preview) and under a GitHub Pages subpath (/<repo>/).
const moduleUrl = new URL("k2pdfopt.mjs", document.baseURI).href;

const engineConfig: ConvertPdfConfig = {
  moduleUrl,
  createWorker: () =>
    new Worker(new URL("../src/engine/worker.ts", import.meta.url), { type: "module" }),
};

/** First-load language: Chinese browsers → zh, everyone else → en. */
const initialLang: "zh" | "en" =
  typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("zh")
    ? "zh"
    : "en";

/** Demo-page shell copy — kept out of the reusable component's message dict. */
const SHELL_COPY = {
  zh: {
    pageTitle: "ReflowPDF — PDF 放大 / 重排，手机阅读",
    trust: "纯本地处理 · 不上传文件",
    h1: "把宽版多栏 PDF，变成手机好读的竖屏大字",
    lede: "自动放大分栏或智能重排，也支持手拖红线无损裁切。全程在你的浏览器本地完成。",
    toolsTitle: "更多工具",
    githubAria: "在 GitHub 查看源码",
  },
  en: {
    pageTitle: "ReflowPDF — Enlarge & reflow PDFs for phone reading",
    trust: "Local in browser · Never uploaded",
    h1: "Make wide PDFs effortless to read on your phone",
    lede: "Magnify columns, smart-reflow pages, or drag cut lines for lossless splitting — 100% in your browser.",
    toolsTitle: "More tools",
    githubAria: "View source on GitHub",
  },
} as const;

/** Sibling tools (the newzone.top family) — cross-links, opens in a new tab. */
const TOOLS = [
  {
    href: "https://www.aishort.top",
    name: { zh: "AI Short", en: "AI Short" },
    desc: { zh: "ChatGPT 快捷指令 / 提示词库", en: "ChatGPT prompt shortcuts" },
  },
  {
    href: "https://prompt.newzone.top",
    name: { zh: "AI 绘图提示词", en: "AI Image Prompts" },
    desc: { zh: "AI 绘图关键词生成器", en: "AI image-prompt generator" },
  },
  {
    href: "https://tools.newzone.top",
    name: { zh: "AI 工具箱", en: "AI Toolbox" },
    desc: { zh: "在线 AI 小工具集", en: "Handy in-browser AI tools" },
  },
  {
    href: "https://talk.newzone.top",
    name: { zh: "AI 思想家圆桌", en: "AI Thinkers’ Roundtable" },
    desc: { zh: "多 AI 圆桌讨论", en: "Multi-AI roundtable chat" },
  },
] as const;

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

function App() {
  const [lang, setLang] = useState<"zh" | "en">(initialLang);
  const messages = lang === "en" ? en : zh;
  const h = SHELL_COPY[lang];
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = h.pageTitle;
  }, [lang, h.pageTitle]);

  return (
    <ConfigProvider theme={opticalTheme}>
      <div className="rp">
        <header className="rp-top">
          <div className="rp-brand">
            <BrandEmblem />
            <span>ReflowPDF</span>
          </div>
          <div className="rp-top-right">
            <span className="rp-trust-pill">
              <i aria-hidden="true" />
              {h.trust}
            </span>
            <span className="rp-lang">
              <Segmented
                size="small"
                value={lang}
                onChange={(v) => setLang(v as "zh" | "en")}
                options={[
                  { label: "中", value: "zh" },
                  { label: "EN", value: "en" },
                ]}
              />
            </span>
            <a
              className="rp-gh-link"
              href={__REPO_URL__}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={h.githubAria}
            >
              <GithubOutlined />
            </a>
          </div>
        </header>

        <main>
          <section className="rp-intro">
            <h1 className="rp-h1">{h.h1}</h1>
            <p className="rp-lede">{h.lede}</p>
          </section>

          <section className="rp-panelwrap">
            <PdfToMobile engineConfig={engineConfig} messages={messages} showHeader={false} />
          </section>

          <section className="rp-tools">
            <h2 className="rp-tools-head">{h.toolsTitle}</h2>
            <div className="rp-tools-grid">
              {TOOLS.map((tool) => (
                <a className="rp-tool" href={tool.href} target="_blank" rel="noopener noreferrer" key={tool.href}>
                  <span className="rp-tool-name">
                    {tool.name[lang]}
                    <span className="rp-tool-arrow" aria-hidden="true">↗</span>
                  </span>
                  <span className="rp-tool-desc">{tool.desc[lang]}</span>
                </a>
              ))}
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

if (new URLSearchParams(location.search).has("selftest")) {
  void selfTest();
} else {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
