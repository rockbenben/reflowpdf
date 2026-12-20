// Fixed inline runtime. Assets exported as file:// must work without a server.
export const NAVIGATION_SCRIPT = String.raw`(() => {
  const bar = document.getElementById("reader-tools");
  const form = document.getElementById("reader-jump");
  const size = document.getElementById("reader-size");
  const input = document.getElementById("reader-page");
  const pages = document.getElementById("reader-pages").children;
  const toc = document.getElementById("toc");
  const tocOpen = document.getElementById("toc-open");
  // The export ID distinguishes replacements at the same path; the path distinguishes copies.
  // Do not include URL fragments: a bookmark still belongs to the same file.
  const key = "reflowpdf-reader-page:" + form.dataset.book + ":" + location.protocol + "//" + location.host + location.pathname;
  const top = () => bar.getBoundingClientRect().height + 16;
  const inOutline = () => toc && pages.length && toc.getBoundingClientRect().bottom <= pages[0].getBoundingClientRect().top && toc.getBoundingClientRect().bottom > top();
  let page = 0, saved = 0, timer, directed;
  const numbered = value => Number.isInteger(value) && value >= 1 && value <= pages.length;
  function current() {
    const line = top() + 2;
    let low = 0, high = pages.length - 1;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (pages[mid].getBoundingClientRect().top <= line) low = mid;
      else high = mid - 1;
    }
    if (window.scrollY > 0 && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2) return pages.length;
    return low + 1;
  }
  function mark(next) {
    page = next;
    input.placeholder = String(next);
  }
  function save() {
    if (saved === page) return;
    saved = page;
    try { localStorage.setItem(key, String(page)); } catch {}
  }
  function track() {
    if (!pages.length || inOutline()) return;
    if (window.scrollY !== directed) {
      directed = undefined;
      mark(current());
    }
    save();
  }
  function jump(next) {
    if (!numbered(next)) return;
    const dest = pages[next - 1];
    window.scrollTo(0, window.scrollY + dest.getBoundingClientRect().top - top());
    directed = window.scrollY;
    mark(next);
    save();
  }
  document.addEventListener("DOMContentLoaded", () => {
    if (!pages.length) return;
    form.hidden = false;
    const measure = () => document.documentElement.style.setProperty("--reader-offset", top() + "px");
    measure();
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(measure).observe(bar);
    let remembered;
    try { remembered = Number(localStorage.getItem(key)); } catch {}
    const anchor = /^#p([1-9][0-9]*)$/.exec(location.hash);
    const explicit = anchor ? Number(anchor[1]) : 0;
    const reloading = performance.getEntriesByType?.("navigation")[0]?.type === "reload";
    if (numbered(explicit) && !reloading) jump(explicit);
    else if (numbered(remembered)) {
      try { history.scrollRestoration = "manual"; } catch {}
      jump(remembered);
    } else if (numbered(explicit)) jump(explicit);
    else { mark(current()); saved = page; }
    form.addEventListener("submit", event => {
      event.preventDefault();
      const next = input.valueAsNumber;
      if (!numbered(next)) return;
      jump(next);
      input.value = "";
    });
    const realign = () => {
      if (!inOutline()) jump(page);
    };
    size.addEventListener("change", realign);
    // Mobile browser controls can change the viewport height while scrolling.
    let width = window.innerWidth;
    window.addEventListener("resize", () => {
      if (width === window.innerWidth) return;
      width = window.innerWidth;
      realign();
    });
    window.addEventListener("scroll", () => {
      if (timer !== undefined) return;
      timer = setTimeout(() => { timer = undefined; track(); }, 120);
    }, { passive: true });
    window.addEventListener("pagehide", track);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") track();
    });
    if (toc && tocOpen) {
      toc.addEventListener("click", event => {
        if (event.target.closest?.("a[href]")) tocOpen.checked = false;
      });
      document.addEventListener("keydown", event => {
        if (event.key === "Escape" && tocOpen.checked) {
          tocOpen.checked = false;
          tocOpen.focus?.();
        }
      });
    }
  });
})();`;
// Keep this digest in sync with the exact script text. The export test verifies it.
export const NAVIGATION_SCRIPT_HASH = "sha256-4qiJcvBoRJqa3lnx0QZuUwElP1B21xk/X6JtS91POKs=";
