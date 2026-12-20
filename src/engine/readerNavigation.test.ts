import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";
import { NAVIGATION_SCRIPT } from "./readerNavigation.js";

function reader({
  id = "book", saved = new Map<string, string>(), hash = "", path = "/reading/index.html", storageBlocked = false, reload = false, sidebarToc = false,
} = {}) {
  const handlers = new Map<string, (ev?: unknown) => void>();
  const event = { preventDefault() {} };
  const subscribe = (scope: string) => (name: string, fn: (ev: typeof event) => void) =>
    handlers.set(scope + name, (ev = event) => fn(ev as typeof event));
  const scrolling = { scrollY: 0, innerWidth: 480, addEventListener: subscribe("win:"), scrollTo: (_x: number, y: number) => {
    scrolling.scrollY = Math.max(0, y);
  } };
  const input = { valueAsNumber: NaN, value: "", placeholder: "" };
  const form = { dataset: { book: id }, hidden: true, addEventListener: subscribe("form:") };
  const size = { addEventListener: subscribe("size:") };
  const barClasses = new Set<string>();
  const bar = {
    getBoundingClientRect: () => ({ height: 80 }),
    classList: {
      remove: (name: string) => { barClasses.delete(name); },
      toggle: (name: string, force?: boolean) => {
        if (force === undefined) barClasses.has(name) ? barClasses.delete(name) : barClasses.add(name);
        else if (force) barClasses.add(name);
        else barClasses.delete(name);
      },
    },
  };
  let reads = 0, pageHeight = 900;
  const children = Array.from({ length: 1408 }, (_, i) => ({
    getBoundingClientRect() { reads++; return { top: 150 + i * pageHeight - scrolling.scrollY }; },
  }));
  const makeLink = (href: string) => {
    const attrs = new Map<string, string>([["href", href]]);
    return {
      getAttribute: (name: string) => attrs.get(name) ?? null,
      setAttribute: (name: string, value: string) => { attrs.set(name, value); },
      removeAttribute: (name: string) => { attrs.delete(name); },
    };
  };
  const tocLinks = [makeLink("#p1"), makeLink("#p3"), makeLink("#p3"), makeLink("#p6")];
  const toc = {
    getBoundingClientRect: () => ({ bottom: sidebarToc ? 720 : 140 - scrolling.scrollY }),
    querySelectorAll: (sel: string) => sel === "a[href^='#p']" ? tocLinks : [],
    addEventListener: subscribe("toc:"),
  };
  let tocFocused = false;
  const tocOpen = { checked: false, focus() { tocFocused = true; } };
  const tocCollapse = { checked: false, addEventListener: subscribe("collapse:") };
  const backdrop = { addEventListener: subscribe("backdrop:") };
  const nodes = { toc, "toc-open": tocOpen, "toc-collapse": tocCollapse, "toc-backdrop": backdrop,
    "reader-tools": bar, "reader-jump": form, "reader-size": size,
    "reader-page": input, "reader-pages": { children } };
  const queued: Array<() => void> = [];
  const location = { hash, protocol: "file:", host: "", pathname: path, href: "file://" + path + hash };
  runInNewContext(NAVIGATION_SCRIPT, {
    document: {
      getElementById: (id: keyof typeof nodes) => nodes[id],
      addEventListener: subscribe("doc:"),
      documentElement: { scrollHeight: 1408 * 900 + 150, style: { setProperty() {} } },
    },
    window: scrolling, innerHeight: 600, location,
    history: { replaceState(_state: unknown, _title: string, url: string) { location.href = url; } },
    performance: { getEntriesByType: () => [{ type: reload ? "reload" : "navigate" }] },
    get localStorage() {
      if (storageBlocked) throw new Error("file storage denied");
      return { getItem: saved.get.bind(saved), setItem: saved.set.bind(saved) };
    },
    setTimeout(fn: () => void) { queued.push(fn); return queued.length; },
  });
  const dispatch = (event: string) => handlers.get(event)!();
  dispatch("doc:DOMContentLoaded");
  return { field: input, form, location, position: () => scrolling.scrollY, jump(n: number) {
    input.valueAsNumber = n; dispatch("form:submit");
  }, scrollTo(y: number) {
    scrolling.scrollY = y; dispatch("win:scroll"); dispatch("win:scroll"); queued.shift()!();
    expect(queued).toHaveLength(0);
  }, viewport(width: number, heightPerPage: number) {
    scrolling.innerWidth = width;
    pageHeight = heightPerPage;
    handlers.get("win:resize")?.();
    dispatch("win:pagehide");
  }, resize() { dispatch("size:change"); }, reads: () => reads,
  barHidden: () => barClasses.has("is-hidden"),
  tocLinks,
  tocOpen, tocCollapse, tocFocused: () => tocFocused,
  toggleCollapse() { tocCollapse.checked = !tocCollapse.checked; dispatch("collapse:change"); },
  rawScroll(y: number) { scrolling.scrollY = y; dispatch("win:scroll"); },
  wheelBackdrop() {
    let prevented = false;
    handlers.get("backdrop:wheel")!({ preventDefault() { prevented = true; } });
    return prevented;
  },
  clickToc(href: string | null) {
    let prevented = false;
    const link = href ? makeLink(href) : null;
    handlers.get("toc:click")!({
      target: { closest: (sel: string) => link && sel === "a[href]" ? link : null },
      preventDefault() { prevented = true; },
    });
    return prevented;
  },
  pressKey(key: string) {
    handlers.get("doc:keydown")!({ key });
  } };
}

it("keeps the reading page through width changes without snapping on height-only resize", () => {
  const saved = new Map<string, string>();
  const a = reader({ saved });
  a.scrollTo(2000);
  expect(a.field.placeholder).toBe("3");
  a.viewport(480, 900);
  expect(a.position()).toBe(2000);
  a.viewport(820, 1500);
  expect(a.position()).toBe(150 + 2 * 1500 - 96);
  expect(reader({ saved }).field.placeholder).toBe("3");
  a.viewport(480, 900);
  expect(a.position()).toBe(150 + 2 * 900 - 96);
});

it("keeps the last page while browsing the outline but saves a real return to page one", () => {
  const saved = new Map<string, string>();
  const a = reader({ saved });
  a.jump(3);
  a.scrollTo(25);
  a.viewport(820, 1500);
  expect(a.position()).toBe(25);
  expect(a.field.placeholder).toBe("3");
  expect(reader({ saved }).field.placeholder).toBe("3");
  a.scrollTo(150);
  expect(reader({ saved }).field.placeholder).toBe("1");
});

it("preserves the outline position on resize and still realigns a reading page", () => {
  const a = reader();
  a.scrollTo(25);
  a.resize();
  expect(a.position()).toBe(25);
  a.scrollTo(1050);
  a.resize();
  expect(a.position()).toBe(1050 - 96);
});

it("tracks the current page without scanning all 1408 pages, and restores only the same export", () => {
  const saved = new Map<string, string>();
  const a = reader({ id: "a", saved });
  const before = a.reads();
  a.scrollTo(150 + 1200 * 900 - 80);
  expect(a.field.placeholder).toBe("1201");
  expect(a.reads() - before).toBeLessThan(16);
  expect(reader({ id: "b", saved }).field.placeholder).toBe("1");
  const copy = reader({ id: "a", saved, path: "/copy/index.html" });
  expect(copy.field.placeholder).toBe("1");
  copy.jump(888);
  expect(reader({ id: "a", saved, path: "/copy/index.html" }).field.placeholder).toBe("888");
  expect(reader({ id: "a", saved }).field.placeholder).toBe("1201");
});

it("prioritizes an explicit page link on open and the last page on reload", () => {
  const saved = new Map([["reflowpdf-reader-page:book:file:///reading/index.html", "80"]]);
  const a = reader({ hash: "#p5", saved });
  expect(a.location.href).toBe("file:///reading/index.html#p5");
  expect(a.field.placeholder).toBe("5");
  a.jump(21);
  a.resize();
  expect(a.field.placeholder).toBe("21");
  const reloaded = reader({ hash: "#p5", reload: true, saved });
  expect(reloaded.field.placeholder).toBe("21");
  expect(reloaded.location.href).toBe("file:///reading/index.html");
});

it("removes a stale back-to-top fragment before restoring progress", () => {
  const saved = new Map([["reflowpdf-reader-page:book:file:///reading/index.html", "5"]]);
  const reopened = reader({ hash: "#reader-top", saved });
  expect(reopened.location.href).toBe("file:///reading/index.html");
  expect(reopened.field.placeholder).toBe("5");
});

it("keeps jumping available when file storage is blocked and rejects invalid pages", () => {
  const a = reader({ storageBlocked: true });
  expect(a.form.hidden).toBe(false);
  a.jump(1408);
  expect(a.field.placeholder).toBe("1408");
  for (const n of [0, 2.5, 1409, NaN]) a.jump(n);
  expect(a.field.placeholder).toBe("1408");
});

it("keeps tracking and realigning pages when TOC is displayed as a side-by-side sidebar", () => {
  const saved = new Map<string, string>();
  const a = reader({ saved, sidebarToc: true });
  a.scrollTo(2000);
  expect(a.field.placeholder).toBe("3");
  expect(reader({ saved, sidebarToc: true }).field.placeholder).toBe("3");
  a.viewport(1280, 1200);
  expect(a.position()).toBe(150 + 2 * 1200 - 96);
});

it("closes the TOC drawer on link click, jumps to the target page, and closes on Escape with focus restoration", () => {
  const a = reader({ sidebarToc: true });
  a.tocOpen.checked = true;
  expect(a.clickToc(null)).toBe(false);
  expect(a.tocOpen.checked).toBe(true);
  expect(a.clickToc("#p4")).toBe(true);
  expect(a.tocOpen.checked).toBe(false);
  expect(a.field.placeholder).toBe("4");
  expect(a.position()).toBe(150 + 3 * 900 - 96);
  a.tocOpen.checked = true;
  a.pressKey("Enter");
  expect(a.tocOpen.checked).toBe(true);
  a.pressKey("Escape");
  expect(a.tocOpen.checked).toBe(false);
  expect(a.tocFocused()).toBe(true);
});

it("highlights the active TOC link matching the current reading page", () => {
  const a = reader({ sidebarToc: true });
  expect(a.tocLinks[0].getAttribute("aria-current")).toBe("location");
  a.jump(4);
  expect(a.tocLinks[0].getAttribute("aria-current")).toBeNull();
  expect(a.tocLinks[2].getAttribute("aria-current")).toBe("location");
  a.jump(6);
  expect(a.tocLinks[2].getAttribute("aria-current")).toBeNull();
  expect(a.tocLinks[3].getAttribute("aria-current")).toBe("location");
});

it("blocks backdrop wheel scrolling only while the drawer is open", () => {
  const a = reader({ sidebarToc: true });
  expect(a.wheelBackdrop()).toBe(false);
  a.tocOpen.checked = true;
  expect(a.wheelBackdrop()).toBe(true);
});

it("auto-hides the toolbar on scroll down, reveals on scroll up, and stays visible on jump", () => {
  const a = reader({ sidebarToc: true });
  expect(a.barHidden()).toBe(false);
  a.rawScroll(300);
  expect(a.barHidden()).toBe(true);
  a.rawScroll(280);
  expect(a.barHidden()).toBe(false);
  a.rawScroll(400);
  expect(a.barHidden()).toBe(true);
  a.jump(2);
  expect(a.barHidden()).toBe(false);
});

it("realigns the current reading page when toggling the wide sidebar collapse control", () => {
  const a = reader({ sidebarToc: true });
  a.scrollTo(2000);
  expect(a.field.placeholder).toBe("3");
  a.toggleCollapse();
  expect(a.position()).toBe(150 + 2 * 900 - 96);
});
