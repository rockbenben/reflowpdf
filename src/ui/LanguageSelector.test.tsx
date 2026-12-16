// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { LanguageSelector } from "./LanguageSelector.js";
import { LOCALES } from "./localeRouting.js";

const LABELS = {
  selectLanguage: "Select language",
  searchLanguage: "Search language",
  noMatch: "No match",
};

let mobileMatches = false;

function mockMatchMedia() {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn((query: string) => ({
      matches: query === "(max-width: 767px)" ? mobileMatches : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

beforeEach(() => {
  mobileMatches = false;
  mockMatchMedia();
});

afterEach(() => {
  cleanup();
  history.replaceState(null, "", "/");
});

describe("LanguageSelector", () => {
  it("refreshes native links on open and preserves the same URL on selection", () => {
    const onSelect = vi.fn();
    render(<LanguageSelector currentLocale="ar" basePath="/pdf/" labels={LABELS} onSelect={onSelect} />);
    const trigger = screen.getByRole("button", { name: /Select language/ });
    for (const suffix of ["?file=a%2Fb&x=1#page=2", "#page=3"]) {
      history.replaceState(null, "", "/pdf/ar/" + suffix);
      fireEvent.click(trigger);
      const link = document.querySelector<HTMLAnchorElement>('a[lang="zh-TW"]')!;
      expect(link.getAttribute("href")).toBe("/pdf/zh-hant/" + suffix);
      expect(link.hreflang).toBe("zh-Hant");
      expect(document.querySelector('a[lang="ar"] .rp-lang-option-name')?.getAttribute("dir")).toBe("rtl");
      fireEvent.click(link);
      expect(onSelect).toHaveBeenLastCalledWith("zh-hant", link.getAttribute("href"));
    }
  });

  it("renders trigger and opens desktop panel with all 19 semantic locale links", () => {
    render(
      <LanguageSelector
        currentLocale="en"
        basePath="/reflowpdf/"
        labels={LABELS}
        onSelect={vi.fn()}
      />,
    );

    const trigger = screen.getByRole("button", { name: "English · Select language" });
    expect(trigger.textContent).toContain("English");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(trigger);

    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const dialog = screen.getByRole("dialog", { name: "Select language" });
    const links = dialog.querySelectorAll("a.rp-lang-option");
    expect(links).toHaveLength(LOCALES.length);

    const jaLink = dialog.querySelector('a[lang="ja"]') as HTMLAnchorElement;
    expect(jaLink).toBeTruthy();
    expect(jaLink.getAttribute("href")).toBe("/reflowpdf/ja/");
    expect(jaLink.getAttribute("hreflang")).toBe("ja");
    expect(jaLink.getAttribute("aria-current")).toBeNull();

    const enLink = dialog.querySelector('a[lang="en"]') as HTMLAnchorElement;
    expect(enLink).toBeTruthy();
    expect(enLink.getAttribute("href")).toBe("/reflowpdf/en/");
    expect(enLink.getAttribute("aria-current")).toBe("page");
    expect(enLink.querySelector(".rp-lang-option-check")).toBeTruthy();

    const huLink = dialog.querySelector('a[lang="hu"]') as HTMLAnchorElement;
    expect(huLink).toBeTruthy();
    expect(huLink.getAttribute("href")).toBe("/reflowpdf/hu/");
    expect(huLink.getAttribute("hreflang")).toBe("hu");
  });

  it("filters locales by native name, code, hreflang, and htmlLang, and shows empty state", () => {
    render(
      <LanguageSelector
        currentLocale="en"
        basePath="/"
        labels={LABELS}
        onSelect={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "English · Select language" }));
    const search = screen.getByLabelText("Search language") as HTMLInputElement;

    fireEvent.change(search, { target: { value: "日本語" } });
    expect(document.querySelectorAll("a.rp-lang-option")).toHaveLength(1);
    expect(document.querySelector('a[lang="ja"]')).toBeTruthy();

    fireEvent.change(search, { target: { value: "zh-hant" } });
    expect(document.querySelectorAll("a.rp-lang-option")).toHaveLength(1);
    expect(document.querySelector('a[lang="zh-TW"]')).toBeTruthy();

    fireEvent.change(search, { target: { value: "pt-BR" } });
    expect(document.querySelectorAll("a.rp-lang-option")).toHaveLength(1);
    expect(document.querySelector('a[hreflang="pt-BR"]')).toBeTruthy();

    fireEvent.change(search, { target: { value: "zh-TW" } });
    expect(document.querySelectorAll("a.rp-lang-option")).toHaveLength(1);
    expect(document.querySelector('a[lang="zh-TW"]')).toBeTruthy();

    fireEvent.change(search, { target: { value: "Magyar" } });
    expect(document.querySelectorAll("a.rp-lang-option")).toHaveLength(1);
    expect(document.querySelector('a[lang="hu"]')).toBeTruthy();

    fireEvent.change(search, { target: { value: "hu" } });
    expect(document.querySelectorAll("a.rp-lang-option")).toHaveLength(1);
    expect(document.querySelector('a[lang="hu"]')).toBeTruthy();

    fireEvent.change(search, { target: { value: "klingon" } });
    expect(document.querySelectorAll("a.rp-lang-option")).toHaveLength(0);
    expect(screen.getByRole("status").textContent).toBe("No match");
  });

  it("handles click selection, active locale click, modifier click, and query reset on reopen", () => {
    const onSelect = vi.fn();
    render(
      <LanguageSelector
        currentLocale="en"
        basePath="/"
        labels={LABELS}
        onSelect={onSelect}
      />,
    );

    const trigger = screen.getByRole("button", { name: "English · Select language" });

    // Search then click another locale -> calls onSelect, closes, and clears query
    fireEvent.click(trigger);
    const search = screen.getByLabelText("Search language") as HTMLInputElement;
    fireEvent.change(search, { target: { value: "ja" } });
    const jaLink = document.querySelector('a[lang="ja"]') as HTMLAnchorElement;
    fireEvent.click(jaLink);

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith("ja", "/ja/");
    expect(screen.queryByRole("dialog", { name: "Select language" })).toBeNull();

    // Reopen -> query is cleared so all 19 locales show
    fireEvent.click(trigger);
    expect((screen.getByLabelText("Search language") as HTMLInputElement).value).toBe("");
    expect(document.querySelectorAll("a.rp-lang-option")).toHaveLength(LOCALES.length);

    // Click active locale -> closes without calling onSelect
    const enLink = document.querySelector('a[lang="en"]') as HTMLAnchorElement;
    fireEvent.click(enLink);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog", { name: "Select language" })).toBeNull();

    // Ctrl / Meta click -> allows browser default navigation without calling onSelect
    fireEvent.click(trigger);
    const frLink = document.querySelector('a[lang="fr"]') as HTMLAnchorElement;
    const ctrlEvent = new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true });
    frLink.dispatchEvent(ctrlEvent);
    expect(ctrlEvent.defaultPrevented).toBe(false);
    expect(onSelect).toHaveBeenCalledTimes(1);

    const metaEvent = new MouseEvent("click", { bubbles: true, cancelable: true, metaKey: true });
    frLink.dispatchEvent(metaEvent);
    expect(metaEvent.defaultPrevented).toBe(false);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("closes desktop panel on Escape (restoring focus) and outside pointerdown", () => {
    render(
      <div>
        <button type="button">Outside</button>
        <LanguageSelector
          currentLocale="en"
          basePath="/"
          labels={LABELS}
          onSelect={vi.fn()}
        />
      </div>,
    );

    const trigger = screen.getByRole("button", { name: "English · Select language" });

    // Escape closes and restores focus to trigger
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Select language" })).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Select language" })).toBeNull();
    expect(document.activeElement).toBe(trigger);

    // Outside pointerdown closes
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Select language" })).toBeTruthy();
    fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));
    expect(screen.queryByRole("dialog", { name: "Select language" })).toBeNull();
  });

  it("opens a bottom Drawer on mobile viewports without auto-focusing the search input", async () => {
    mobileMatches = true;
    history.replaceState(null, "", "/zh/?debug#top");
    render(
      <LanguageSelector
        currentLocale="zh"
        basePath="/"
        labels={LABELS}
        onSelect={vi.fn()}
      />,
    );

    const trigger = screen.getByRole("button", { name: "简体中文 · Select language" });
    fireEvent.click(trigger);

    const search = (await screen.findByLabelText("Search language")) as HTMLInputElement;
    expect(document.activeElement).not.toBe(search);

    await waitFor(() => {
      const drawer = document.querySelector(".rp-lang-drawer");
      expect(drawer).toBeTruthy();
      expect(drawer?.querySelectorAll("a.rp-lang-option")).toHaveLength(LOCALES.length);
      expect(drawer?.querySelector('a[lang="en"]')?.getAttribute("href")).toBe("/en/?debug#top");
    });
  });
});
