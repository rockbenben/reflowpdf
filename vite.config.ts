import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Sandbox dev/build for the browser demo (also GitHub Pages / EdgeOne Pages build).
// - base "./" → works under any subpath (https://user.github.io/<repo>/ or /)
// - publicDir = dist/ → serves k2pdfopt.{mjs,wasm} at the site root
// - __REPO_URL__ / __SITE_URL__ / __ENGINE_BASE_URL__ are injected at build time
const repoUrl = process.env.GITHUB_REPOSITORY
  ? `https://github.com/${process.env.GITHUB_REPOSITORY}`
  : "https://github.com/rockbenben/reflowpdf";
const siteUrl = (process.env.SITE_URL || "https://rockbenben.github.io/reflowpdf").replace(/\/+$/, "");
const engineBaseUrl = process.env.VITE_ENGINE_BASE_URL || "";

export default defineConfig({
  root: "sandbox",
  base: "./",
  publicDir: "../dist",
  plugins: [react()],
  define: {
    __REPO_URL__: JSON.stringify(repoUrl),
    __SITE_URL__: JSON.stringify(siteUrl),
    __ENGINE_BASE_URL__: JSON.stringify(engineBaseUrl),
  },
  server: { fs: { allow: [".."] } },
  build: { outDir: "../sandbox-dist", emptyOutDir: true },
  // The k2pdfopt worker is a module worker (`{ type: "module" }`) and lazily
  // import()s the hybrid-only pdf.js/pdf-lib code — code-splitting a worker
  // requires the ES output format (Vite's default "iife" cannot split).
  worker: { format: "es" },
});
