#!/usr/bin/env node
/**
 * Post-build generator for static multilingual SEO pages, root locale redirect, sitemap.xml, and robots.txt.
 *
 * Reads the Vite-built `sandbox-dist/index.html` and emits:
 *   - 19 localized HTML entry points at `sandbox-dist/<code>/index.html` (`/<code>/`, including `/en/`)
 *   - Smart `noindex, follow` root redirect page at `sandbox-dist/index.html` (`/`)
 * All locale pages share the same built JS/CSS/WASM assets via relative `../` paths.
 */
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LOCALE_STORAGE_KEY, resolveLanguage } from "../src/ui/resolveLanguage.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST_DIR = path.join(ROOT, "sandbox-dist");
const LOCALES_DIR = path.join(ROOT, "src", "locales");
const MANIFEST_PATH = path.join(ROOT, "src", "ui", "locale-manifest.json");

const SITE_URL = (process.env.SITE_URL || "https://pdf.newzone.top").replace(/\/+$/, "");
const REPO_URL = process.env.GITHUB_REPOSITORY
  ? `https://github.com/${process.env.GITHUB_REPOSITORY}`
  : "https://github.com/rockbenben/reflowpdf";
const OG_IMAGE_ZH = `${SITE_URL}/og-image.png`;
const OG_IMAGE_EN = `${SITE_URL}/og-image-en.png`;

function ogImageFor(meta) {
  return meta.code === "zh" || meta.code === "zh-hant" ? OG_IMAGE_ZH : OG_IMAGE_EN;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeXml(str) {
  return escapeHtml(str);
}

function safeJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replace(/</g, "\\u003c");
}

function canonicalOf(meta) {
  return `${SITE_URL}/${meta.code}/`;
}

function relativeHref(_currentMeta, targetMeta) {
  return `../${targetMeta.code}/`;
}

/**
 * Extract Vite-emitted module scripts, modulepreloads, and stylesheets from the built index.html.
 */
function extractViteHeadAssets(builtHtml) {
  const headMatch = /<head\b[^>]*>([\s\S]*?)<\/head>/i.exec(builtHtml);
  const head = headMatch ? headMatch[1] : builtHtml;
  const assets = [];

  for (const m of head.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>\s*<\/script>/gi)) {
    if (!/^https?:\/\//i.test(m[1])) assets.push(m[0]);
  }
  for (const m of head.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0];
    const hrefMatch = /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag);
    if (
      hrefMatch &&
      !/^https?:\/\//i.test(hrefMatch[1]) &&
      /\brel\s*=\s*["'](?:stylesheet|modulepreload)["']/i.test(tag)
    ) {
      assets.push(tag);
    }
  }
  if (assets.length === 0) {
    throw new Error("Could not find any Vite-emitted script/stylesheet tags in sandbox-dist/index.html");
  }
  return assets;
}

function rewriteAssetPrefix(tags, assetPrefix) {
  if (assetPrefix === "./") return tags;
  return tags.map((tag) =>
    tag.replace(/\b(src|href)\s*=\s*(["'])\.\//g, `$1=$2${assetPrefix}`),
  );
}

export function renderHtml(meta, bundle, allLocales, defaultMeta, viteAssets) {
  const { ui, shell } = bundle;
  const assetPrefix = "../";
  const canonical = canonicalOf(meta);
  const ogImage = ogImageFor(meta);
  const rewrittenAssets = rewriteAssetPrefix(viteAssets, assetPrefix);

  const hreflangLinks = allLocales
    .map(
      (item) =>
        `    <link rel="alternate" hreflang="${escapeHtml(item.hreflang)}" href="${escapeHtml(canonicalOf(item))}" />`,
    )
    .concat(`    <link rel="alternate" hreflang="x-default" href="${escapeHtml(canonicalOf(defaultMeta))}" />`)
    .join("\n");

  const ogAlternates = allLocales
    .filter((item) => item.code !== meta.code)
    .map((item) => `    <meta property="og:locale:alternate" content="${escapeHtml(item.ogLocale)}" />`)
    .join("\n");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "ReflowPDF",
    url: canonical,
    description: shell.metaDescription,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any (modern web browser)",
    inLanguage: meta.htmlLang,
    browserRequirements: "Requires WebAssembly and a Web Worker",
    featureList: shell.jsonLdFeatures,
    codeRepository: REPO_URL,
    author: {
      "@type": "Organization",
      name: "rockbenben",
      url: "https://github.com/rockbenben",
    },
  };

  const modes = [
    [ui.layoutMagnify, ui.descMagnify],
    [ui.layoutHybrid, ui.descHybrid],
    [ui.layoutPreserve, ui.descPreserve],
    [ui.layoutReflow, ui.descReflow],
    [ui.layoutSplit, ui.descSplit],
  ];

  const navLinks = allLocales
    .map(
      (item) =>
        `<a href="${escapeHtml(relativeHref(meta, item))}" hreflang="${escapeHtml(item.hreflang)}" lang="${escapeHtml(item.htmlLang)}" dir="${escapeHtml(item.dir)}">${escapeHtml(item.nativeName)}</a>`,
    )
    .join(" · ");

  return `<!doctype html>
<html lang="${escapeHtml(meta.htmlLang)}" dir="${escapeHtml(meta.dir)}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="rp-locale" content="${escapeHtml(meta.code)}" />
    <meta name="rp-root" content="${escapeHtml(assetPrefix)}" />
    <title>${escapeHtml(shell.pageTitle)}</title>
    <meta name="description" content="${escapeHtml(shell.metaDescription)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
${hreflangLinks}
    <link rel="icon" href="${escapeHtml(assetPrefix)}favicon.ico" sizes="any" />
    <link rel="icon" href="${escapeHtml(assetPrefix)}favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="${escapeHtml(assetPrefix)}apple-touch-icon.png" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="ReflowPDF" />
    <meta property="og:locale" content="${escapeHtml(meta.ogLocale)}" />
${ogAlternates}
    <meta property="og:title" content="${escapeHtml(shell.pageTitle)}" />
    <meta property="og:description" content="${escapeHtml(shell.metaDescription)}" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta property="og:image:width" content="1280" />
    <meta property="og:image:height" content="640" />
    <meta property="og:image:alt" content="${escapeHtml(shell.ogImageAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(shell.pageTitle)}" />
    <meta name="twitter:description" content="${escapeHtml(shell.metaDescription)}" />
    <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
    <meta name="twitter:image:alt" content="${escapeHtml(shell.ogImageAlt)}" />
    <script type="application/ld+json">
${safeJsonLd(jsonLd)}
    </script>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap"
      rel="stylesheet"
    />
    <style>
      body { margin: 0; background: #f5f7fa; font-family: system-ui, sans-serif; color: #111820; }
    </style>
${rewrittenAssets.map((tag) => `    ${tag}`).join("\n")}
  </head>
  <body>
    <div id="root">
      <main class="rp">
        <header class="rp-top">
          <div class="rp-brand"><span>ReflowPDF</span></div>
          <span class="rp-trust-pill">${escapeHtml(shell.trust)}</span>
        </header>
        <section class="rp-intro">
          <h1 class="rp-h1">${escapeHtml(shell.h1)}</h1>
          <p class="rp-lede">${escapeHtml(shell.lede)}</p>
        </section>
        <section aria-label="${escapeHtml(ui.layout)}">
          <h2>${escapeHtml(ui.layout)}</h2>
          <ul>
${modes.map(([name, desc]) => `            <li><strong>${escapeHtml(name)}</strong>: ${escapeHtml(desc)}</li>`).join("\n")}
          </ul>
        </section>
        <nav aria-label="${escapeHtml(shell.langSwitcherAria)}">
          ${navLinks}
        </nav>
      </main>
    </div>
  </body>
</html>
`;
}

export function renderRootRedirectHtml(defaultMeta, defaultBundle, allLocales) {
  const codes = allLocales.map((item) => item.code);
  const redirectScript = `(function () {
      const supported = ${JSON.stringify(codes)};
      let saved;
      try {
        saved = localStorage.getItem(${JSON.stringify(LOCALE_STORAGE_KEY)});
      } catch {} // Restricted storage still permits browser language detection.
      const languages = navigator.languages?.length ? navigator.languages : [navigator.language || ""];
      const target = supported.includes(saved) ? saved :
        (${resolveLanguage})(languages, supported, ${JSON.stringify(defaultMeta.code)});
      const base = location.pathname.replace(/index\\.html?$/i, "").replace(/\\/?$/, "/");
      location.replace(base + target + "/" + location.search + location.hash);
    })();`;

  const navLinks = allLocales
    .map(
      (item) =>
        `<a href="./${escapeHtml(item.code)}/" hreflang="${escapeHtml(item.hreflang)}" lang="${escapeHtml(item.htmlLang)}" dir="${escapeHtml(item.dir)}">${escapeHtml(item.nativeName)}</a>`,
    )
    .join(" · ");

  return `<!doctype html>
<html lang="${escapeHtml(defaultMeta.htmlLang)}" dir="${escapeHtml(defaultMeta.dir)}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, follow" />
    <title>${escapeHtml(defaultBundle.shell.pageTitle)}</title>
    <link rel="canonical" href="${escapeHtml(canonicalOf(defaultMeta))}" />
    <link rel="icon" href="./favicon.ico" sizes="any" />
    <link rel="icon" href="./favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="./apple-touch-icon.png" />
    <script>${redirectScript}</script>
    <meta http-equiv="refresh" content="0;url=./${escapeHtml(defaultMeta.code)}/" />
    <style>
      body { margin: 0; padding: 24px; background: #f5f7fa; font-family: system-ui, sans-serif; color: #111820; }
      a { color: #1664c0; }
      nav { margin-top: 12px; line-height: 1.8; font-size: 14px; }
    </style>
  </head>
  <body>
    <p><a href="./${escapeHtml(defaultMeta.code)}/">Redirecting to ReflowPDF…</a></p>
    <nav aria-label="${escapeHtml(defaultBundle.shell.langSwitcherAria)}">
      ${navLinks}
    </nav>
  </body>
</html>
`;
}

export function renderSitemap(allLocales, defaultMeta) {
  const defaultUrl = canonicalOf(defaultMeta);
  const urlBlocks = allLocales
    .map((item) => {
      const loc = canonicalOf(item);
      const links = allLocales
        .map(
          (alt) =>
            `    <xhtml:link rel="alternate" hreflang="${escapeXml(alt.hreflang)}" href="${escapeXml(canonicalOf(alt))}" />`,
        )
        .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(defaultUrl)}" />`)
        .join("\n");
      return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n${links}\n  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlBlocks}
</urlset>
`;
}

async function main() {
  const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
  const defaultMeta = manifest.find((m) => m.default) ?? manifest[0];
  const builtIndexPath = path.join(DIST_DIR, "index.html");
  const builtHtml = await readFile(builtIndexPath, "utf8");
  const viteAssets = extractViteHeadAssets(builtHtml);

  const bundles = new Map();
  for (const meta of manifest) {
    const file = path.join(LOCALES_DIR, `${meta.code}.json`);
    bundles.set(meta.code, JSON.parse(await readFile(file, "utf8")));
  }

  for (const meta of manifest) {
    const html = renderHtml(meta, bundles.get(meta.code), manifest, defaultMeta, viteAssets);
    const outDir = path.join(DIST_DIR, meta.code);
    await mkdir(outDir, { recursive: true });
    await writeFile(path.join(outDir, "index.html"), html, "utf8");
  }

  await writeFile(
    builtIndexPath,
    renderRootRedirectHtml(defaultMeta, bundles.get(defaultMeta.code), manifest),
    "utf8",
  );
  await writeFile(path.join(DIST_DIR, "sitemap.xml"), renderSitemap(manifest, defaultMeta), "utf8");
  await writeFile(
    path.join(DIST_DIR, "robots.txt"),
    `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`,
    "utf8",
  );
  await copyFile(path.join(ROOT, "edgeone.json"), path.join(DIST_DIR, "edgeone.json"));
  await copyFile(path.join(ROOT, "docs", "og-image.png"), path.join(DIST_DIR, "og-image.png"));
  await copyFile(path.join(ROOT, "docs", "og-image-en.png"), path.join(DIST_DIR, "og-image-en.png"));
  await copyFile(path.join(ROOT, "sandbox", "static", "favicon.ico"), path.join(DIST_DIR, "favicon.ico"));
  await copyFile(path.join(ROOT, "sandbox", "static", "favicon.svg"), path.join(DIST_DIR, "favicon.svg"));
  await copyFile(
    path.join(ROOT, "sandbox", "static", "apple-touch-icon.png"),
    path.join(DIST_DIR, "apple-touch-icon.png"),
  );
  await writeFile(path.join(DIST_DIR, ".nojekyll"), "", "utf8");

  console.log(
    `Generated ${manifest.length} localized HTML pages + root redirect index.html, sitemap.xml, robots.txt, edgeone.json, og-image(-en).png, favicons, and .nojekyll in sandbox-dist/`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
