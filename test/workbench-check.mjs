import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://127.0.0.1:5173/";
const pdf = fileURLToPath(new URL("fixtures/two-col.pdf", import.meta.url));
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH }
  : { channel: "chrome" });

try {
  const page = await browser.newPage();
  const role = (role, name) => page.getByRole(role, { name });
  const open = async (locale) => {
    await page.goto(new URL(locale + "/", base).href, { waitUntil: "domcontentloaded" });
    await page.getByRole("tab").first().waitFor();
  };
  const assertFits = async () => {
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url());
  };

  await open("en");
  await page.evaluate(() => {
    const key = "reflowpdf.settings.v1";
    const settings = JSON.parse(localStorage.getItem(key));
    settings.layout = "reflow";
    settings.fontScale = 1.3;
    settings.device = "tablet";
    settings.html.quality = 57;
    localStorage.setItem(key, JSON.stringify(settings));
  });
  await open("en");
  const scale = page.getByRole("slider");
  assert.equal(await scale.getAttribute("aria-valuenow"), "1.3");
  await scale.press("ArrowRight");
  await role("tab", /Column split/).click();
  await role("button", /2 cols/).click();
  await role("tab", /PDF to HTML/).click();
  const quality = role("spinbutton", "Quality");
  assert.equal(await quality.inputValue(), "57");
  await quality.fill("63");
  await quality.press("Enter");
  await open("en");
  assert.equal(await quality.inputValue(), "63");
  await role("tab", /Column split/).click();
  assert.equal(await role("spinbutton", "Columns").inputValue(), "2");
  await role("tab", /Auto reflow/).click();
  assert.equal(await scale.getAttribute("aria-valuenow"), "1.4");
  await page.getByText("Magnify", { exact: true }).click();

  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    role("button", /Choose PDFs/).press("Enter"),
  ]);
  assert(chooser.isMultiple());
  await chooser.setFiles(pdf);
  await role("heading", "two-col.pdf").waitFor();
  await role("button", /Convert for tablet/).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    role("button", /Download tablet PDF/).click(),
  ]);
  assert.equal((await readFile(await download.path())).toString("ascii", 0, 5), "%PDF-");
  await role("button", /Remove/).click();
  await role("button", /Choose PDFs/).waitFor();

  await page.setViewportSize({ width: 320, height: 720 });
  for (const locale of ["zh", "de", "ar"]) {
    await open(locale);
    const tabs = await page.getByRole("tab").all();
    assert.equal(tabs.length, 3);
    for (const tab of tabs) {
      await tab.click();
      assert.equal(await tab.getAttribute("aria-selected"), "true");
      await assertFits();
    }
  }
  console.log("Workbench settings, keyboard upload, PDF download and narrow layouts passed.");
} finally {
  await browser.close();
}
