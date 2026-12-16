import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

// Sandbox dev/build for the browser demo (also GitHub Pages / EdgeOne Pages build).
// - base "./" → works under any subpath (https://user.github.io/<repo>/ or /)
// - dev serves dist/ directly. Pages emits the engine separately below.
// - __REPO_URL__ / __SITE_URL__ / __ENGINE_BASE_URL__ are injected at build time
const repoUrl = process.env.GITHUB_REPOSITORY
  ? `https://github.com/${process.env.GITHUB_REPOSITORY}`
  : "https://github.com/rockbenben/reflowpdf";
const siteUrl = (process.env.SITE_URL || "https://pdf.newzone.top").replace(/\/+$/, "");
const engineBaseUrl = process.env.VITE_ENGINE_BASE_URL?.trim() || "";

// EdgeOne Pages caps individual files at 25 MiB. Keep dist/ intact for Node
// consumers and allow the UI-only test build to run without the WASM toolchain.
function engineAssets() {
  const assets: Record<string, Buffer> = {};
  const parts: { path: string; size: number }[] = [];
  if (!engineBaseUrl && existsSync("dist/k2pdfopt.wasm")) {
    assets["k2pdfopt.mjs"] = readFileSync("dist/k2pdfopt.mjs");
    const wasm = readFileSync("dist/k2pdfopt.wasm");
    const chunkSize = 20 * 1024 * 1024;
    const hash = createHash("sha256").update(wasm).digest("hex").slice(0, 16);
    for (let offset = 0; offset < wasm.length; offset += chunkSize) {
      const chunk = wasm.subarray(offset, offset + chunkSize);
      const path = `assets/k2pdfopt-${hash}-${String(parts.length).padStart(3, "0")}.bin`;
      assets[path] = chunk;
      parts.push({ path, size: chunk.length });
    }
  }
  return { assets, parts };
}

export default defineConfig(({ command }) => {
  const { assets, parts } = command === "build" ? engineAssets() : { assets: {}, parts: [] };
  return {
    root: "sandbox",
    base: "./",
    publicDir: "../dist",
    // Keep the encoders' WASM URLs relative to their original ES modules in dev.
    optimizeDeps: {
      exclude: ["@jsquash/avif", "@jsquash/webp", "@jsquash/jpeg"],
      include: ["wasm-feature-detect"],
    },
    plugins: [react(), {
      name: "pages-engine",
      generateBundle() {
        // PDF.js requests these on demand for e.g. CJK text and JPEG 2000 scans.
        for (const dir of ["cmaps", "standard_fonts", "iccs", "wasm"]) {
          const base = `node_modules/pdfjs-dist/${dir}`;
          for (const file of readdirSync(base)) {
            if (file.startsWith("quickjs")) continue;
            this.emitFile({
              type: "asset", fileName: `pdfjs/${dir}/${file}`, source: readFileSync(`${base}/${file}`),
            });
          }
        }
        for (const [fileName, source] of Object.entries(assets)) {
          this.emitFile({ type: "asset", fileName, source });
        }
      },
    }],
    define: {
      __PDFJS_ASSETS__: JSON.stringify(command === "build"
        ? "../pdfjs/" : "/@fs/" + resolve("node_modules/pdfjs-dist").replaceAll("\\", "/") + "/"),
      __REPO_URL__: JSON.stringify(repoUrl),
      __SITE_URL__: JSON.stringify(siteUrl),
      __ENGINE_BASE_URL__: JSON.stringify(engineBaseUrl),
      __ENGINE_PARTS__: JSON.stringify(parts),
    },
    server: { fs: { allow: [".."] } },
    build: { outDir: "../sandbox-dist", emptyOutDir: true, copyPublicDir: false },
    // The k2pdfopt worker is a module worker (`{ type: "module" }`) and lazily
    // import()s the hybrid-only pdf.js/pdf-lib code — code-splitting a worker
    // requires the ES output format (Vite's default "iife" cannot split).
    worker: { format: "es" },
  };
});
