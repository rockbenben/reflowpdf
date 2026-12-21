import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, type Browser } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { readerLanguages } from "../ui/readerLanguages.js";
import { htmlWriter } from "./pdfToHtml.js";

const chrome = process.env.CHROME_PATH || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find(path => existsSync(path));

describe.skipIf(!chrome)("offline reader in Chrome", () => {
  let browser: Browser;
  let dir: string;
  let html: string;
  const bookmark = '<li><a href="#p4">Chapter four</a></li>';

  beforeAll(async () => {
    browser = await chromium.launch({ executablePath: chrome });
    dir = await mkdtemp(join(tmpdir(), "reflowpdf-reader-"));
    const page = await browser.newPage();
    const jpeg = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 800;
      canvas.height = 1200;
      return canvas.toDataURL("image/jpeg");
    });
    await page.close();
    vi.stubGlobal("FileReader", class {
      result = jpeg;
      onload!: () => void;
      readAsDataURL() { this.onload(); }
    });
    try {
      const writer = htmlWriter({ zip: false, bookmarks: true, format: "jpeg", width: 800, quality: 50 },
        "Book", `<ul>${bookmark}</ul>`, "Contents", undefined, { pageCount: 6, id: "book" });
      for (let i = 1; i <= 6; i++) await writer.page(i, 1200, new ArrayBuffer(0));
      html = await writer.finish().text();
    } finally {
      vi.unstubAllGlobals();
    }
    await writeFile(join(dir, "book.html"), html);
  });

  afterAll(async () => {
    await browser?.close();
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it.each(["#p2", "#reader-top"])("resumes page five when returning with %s", async hash => {
    const page = await browser.newPage({ viewport: { width: 540, height: 720 } });
    await page.goto(pathToFileURL(join(dir, "book.html")).href + hash);
    const field = page.locator("#reader-page");
    expect(await field.getAttribute("placeholder")).toBe(hash === "#p2" ? "2" : "1");
    await field.fill("5");
    await field.press("Enter");
    if (hash === "#reader-top") {
      const url = page.url();
      await page.goto("about:blank");
      await page.goto(url);
    } else await page.reload();
    // Wait beyond the scroll handler's 120 ms storage update after native fragment scrolling.
    await page.waitForTimeout(300);
    expect(await field.getAttribute("placeholder")).toBe("5");
    expect(await page.locator("#p5").evaluate(el => Math.abs(el.getBoundingClientRect().top -
      document.querySelector("#reader-tools")!.getBoundingClientRect().height - 16))).toBeLessThan(2);
    expect(await page.evaluate(() => localStorage.getItem("reflowpdf-reader-page:book:file://" + location.pathname))).toBe("5");
    await page.locator(".toc-toggle").click();
    await page.locator("nav a").click();
    expect(await field.getAttribute("placeholder")).toBe("4");
    expect(await page.locator("#toc-open").isChecked()).toBe(false);
    await page.close();
  });

  it("switches the downloaded toolbar offline under its actual CSP", async () => {
    const writer = htmlWriter({ zip: false, bookmarks: false, format: "jpeg", width: 800, quality: 50 },
      "Book", "", "Contents", undefined, { pageCount: 6, id: "languages" }, await readerLanguages("en"));
    await writeFile(join(dir, "languages.html"), await writer.finish().text());
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true });
    try {
      await page.goto(pathToFileURL(join(dir, "languages.html")).href);
      // Desktop toolbar alignment and divider
      const desktopLayout = await page.evaluate(() => {
        const displayHeading = document.querySelector("#display-mode .reader-group-heading")!;
        const langGroup = document.querySelector(".reader-language")!;
        const langHeading = langGroup.querySelector(".reader-group-heading")!;
        return {
          topDelta: Math.abs(displayHeading.getBoundingClientRect().top - langHeading.getBoundingClientRect().top),
          borderStartWidth: parseFloat(getComputedStyle(langGroup).borderInlineStartWidth),
        };
      });
      expect(desktopLayout.topDelta).toBeLessThanOrEqual(1);
      expect(desktopLayout.borderStartWidth).toBe(1);

      const selector = page.getByRole("combobox", { name: "Select language" });
      expect(await selector.locator("option").count()).toBe(19);
      await selector.selectOption("ar");
      expect(await page.locator("html").getAttribute("dir")).toBe("rtl");
      expect(await page.locator('[data-reader-text="display"]').textContent()).toBe("العرض");

      // Persists across reload under real CSP on file://
      await page.reload();
      expect(await page.locator("html").getAttribute("lang")).toBe("ar");
      expect(await page.locator("html").getAttribute("dir")).toBe("rtl");
      expect(await page.locator("#reader-language").inputValue()).toBe("ar");

      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 720 });
        for (const lang of ["ar", "id", "pt-BR", "ja"]) {
          await page.locator("#reader-language").selectOption(lang);
          const bounds = await page.locator("#reader-tools").boundingBox();
          expect(bounds!.x).toBeGreaterThanOrEqual(0);
          expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
        }
      }
      expect(await page.locator('[data-reader-text="display"]').textContent()).toBe("表示");
    } finally {
      await page.close();
    }
  });

  it("keeps the toolbar single-row across long locales on desktop and compact icon viewports", async () => {
    const languages = await readerLanguages("en");
    const writer = htmlWriter({ zip: false, bookmarks: true, format: "jpeg", width: 1200, quality: 50 },
      "Book", `<ul>${bookmark}</ul>`, "Contents", undefined, { pageCount: 6, id: "layout" }, languages);
    const markup = (await writer.finish().text()).replace(
      '<main id="reader-pages">',
      '<main id="reader-pages"><img id="p1" width="1200" height="800" alt="1" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">',
    );
    await writeFile(join(dir, "layout.html"), markup);
    const page = await browser.newPage({ viewport: { width: 1436, height: 720 }, offline: true });
    try {
      await page.goto(pathToFileURL(join(dir, "layout.html")).href);
      for (const width of [1436, 1280, 1080]) {
        await page.setViewportSize({ width, height: 720 });
        for (const lang of ["en", "fr", "it", "hu", "es", "ru", "pt-BR", "id", "ar"]) {
          await page.locator("#reader-language").selectOption(lang);
          const layout = await page.evaluate(() => {
            const bar = document.getElementById("reader-tools")!;
            const items = Array.from(bar.children).filter(el => getComputedStyle(el).display !== "none");
            const bottoms = items.map(el => el.getBoundingClientRect().bottom);
            const rect = bar.getBoundingClientRect();
            const iconDisplay = getComputedStyle(document.querySelector("#display-mode .r-ico")!).display;
            return {
              bottomSpread: Math.max(...bottoms) - Math.min(...bottoms),
              overflow: rect.right > window.innerWidth + 0.5 || rect.left < -0.5,
              iconDisplay,
              darkTitle: document.querySelector('[data-reader-title="dark"]')!.getAttribute("title"),
            };
          });
          expect(layout.bottomSpread, `${lang} at ${width}px`).toBeLessThanOrEqual(4);
          expect(layout.overflow, `${lang} at ${width}px`).toBe(false);
          expect(layout.iconDisplay).toBe(width >= 1436 ? "none" : "block");
          expect(layout.darkTitle).toBe(languages.options.find(item => item.lang === lang)!.labels.dark);
        }
      }
    } finally {
      await page.close();
    }
  });

  async function openPreview(markup: string, width: number) {
    const page = await browser.newPage();
    await page.route("http://localhost/preview", route => route.fulfill({ contentType: "text/html",
      body: `<iframe sandbox="allow-same-origin" width="${width}" height="720"></iframe>` }));
    await page.goto("http://localhost/preview");
    await page.evaluate(markup => {
      document.querySelector("iframe")!.src = URL.createObjectURL(new Blob([markup], { type: "text/html" }));
    }, markup);
    const frame = page.frameLocator("iframe");
    await frame.locator("#toc").waitFor({ state: "attached" });
    return { page, frame };
  }

  it("keeps toolbar controls clickable while scrolling a long inline outline", async () => {
    const entries = Array.from({ length: 60 }, (_, i) => `<li><a href="#p4">Section ${i + 1}</a></li>`);
    const { page, frame } = await openPreview(html.replace(bookmark, entries.join("")), 480);
    await frame.locator("body").evaluate(() => window.scrollTo(0, 500));
    expect(await frame.locator("#toc").evaluate(el => el.getBoundingClientRect().bottom)).toBeGreaterThan(720);
    // Locator.click() can scroll back to the top to avoid an overlay.
    async function clickInPlace(text: string) {
      const box = await frame.getByText(text, { exact: true }).boundingBox();
      if (!box) throw new Error(`Missing toolbar control: ${text}`);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    }
    await clickInPlace("Dark");
    expect(await frame.locator('#display-mode input[value="dark"]').isChecked()).toBe(true);
    await clickInPlace("Original size");
    expect(await frame.locator('#reader-size input[value="actual"]').isChecked()).toBe(true);
    expect(await frame.locator("body").evaluate(() => scrollY)).toBe(500);
    await clickInPlace("Section 20");
    await expect.poll(() => frame.locator("#p4").evaluate(el => Math.abs(el.getBoundingClientRect().top -
      parseFloat(getComputedStyle(el).scrollMarginTop)))).toBeLessThan(2);
    await page.close();
  });

  it("keeps the narrow sandbox preview scrollable after following a bookmark", async () => {
    const { page, frame } = await openPreview(html, 540);
    expect(await frame.locator(".toc-toggle").isVisible()).toBe(false);
    await frame.locator("nav a").click();
    expect(await frame.locator("html").evaluate(el => getComputedStyle(el).overflow)).not.toBe("hidden");
    const target = frame.locator("#p4");
    await expect.poll(() => target.evaluate(el => Math.abs(el.getBoundingClientRect().top -
      parseFloat(getComputedStyle(el).scrollMarginTop)))).toBeLessThan(2);
    await target.hover({ position: { x: 100, y: 100 } });
    await page.mouse.wheel(0, 350);
    await expect.poll(() => target.evaluate(el => el.getBoundingClientRect().top)).toBeLessThan(0);
    await frame.locator(".top").click();
    await expect.poll(() => frame.locator("body").evaluate(() => scrollY)).toBe(0);
    await page.close();
  });
});
