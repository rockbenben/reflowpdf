import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { readerLocales } from "./scripts/reader-languages.mjs";

// Separate from vite.config.ts (which roots at sandbox/ for the browser demo).
// Tests live under src/ at the project root.
export default defineConfig({
  plugins: [react()],
  define: { __READER_LANGUAGES__: JSON.stringify(readerLocales()) },
  test: {
    root: ".",
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.mjs"],
  },
});
