// Fixed inline runtime. Assets exported as file:// must work without a server.
export const NAVIGATION_SCRIPT = String.raw`(() => {
  const bar = document.getElementById("reader-tools");
  const form = document.getElementById("reader-jump");
  const size = document.getElementById("reader-size");
  const input = document.getElementById("reader-page");
  const pages = document.getElementById("reader-pages").children;
  const toc = document.getElementById("toc");
  const tocOpen = document.getElementById("toc-open");
  const tocCollapse = document.getElementById("toc-collapse");
  const backdrop = document.getElementById("toc-backdrop");
  // The export ID distinguishes replacements at the same path; the path distinguishes copies.
  // Do not include URL fragments: a bookmark still belongs to the same file.
  const key = "reflowpdf-reader-page:" + form.dataset.book + ":" + location.protocol + "//" + location.host + location.pathname;
  const top = () => bar.getBoundingClientRect().height + 16;
  const inOutline = () => toc && pages.length && toc.getBoundingClientRect().bottom <= pages[0].getBoundingClientRect().top && toc.getBoundingClientRect().bottom > top();
  const showBar = () => bar.classList?.remove("is-hidden");
  let page = 0, saved = 0, timer, directed, lastY = 0, tocLinks = [], activeToc = null;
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
    if (tocLinks.length) {
      let best = null;
      for (const item of tocLinks) {
        if (item.page <= next && (!best || item.page >= best.page)) best = item;
      }
      const hit = best ? best.link : null;
      if (activeToc !== hit) {
        activeToc?.removeAttribute?.("aria-current");
        activeToc = hit;
        activeToc?.setAttribute?.("aria-current", "location");
      }
    }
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
    showBar();
    window.scrollTo(0, window.scrollY + dest.getBoundingClientRect().top - top());
    directed = window.scrollY;
    lastY = window.scrollY;
    mark(next);
    save();
  }
  document.addEventListener("DOMContentLoaded", () => {
    if (!pages.length) return;
    if (toc) document.documentElement.classList?.add("drawer-ready");
    form.hidden = false;
    tocLinks = toc?.querySelectorAll
      ? Array.from(toc.querySelectorAll("a[href^='#p']")).map(link => {
          const m = /^#p([1-9][0-9]*)$/.exec(link.getAttribute?.("href") || "");
          return m ? { link, page: Number(m[1]) } : null;
        }).filter(Boolean)
      : [];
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
      // Native fragment scrolling can run after DOMContentLoaded and undo the jump.
      if (location.hash === "#reader-top" || numbered(explicit)) {
        try { history.replaceState(history.state, "", location.href.split("#")[0]); } catch {}
      }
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
    tocCollapse?.addEventListener?.("change", realign);
    // Mobile browser controls can change the viewport height while scrolling.
    let width = window.innerWidth;
    window.addEventListener("resize", () => {
      if (width === window.innerWidth) return;
      width = window.innerWidth;
      realign();
    });
    window.addEventListener("scroll", () => {
      const maxY = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      const y = Math.max(0, Math.min(window.scrollY, maxY));
      if (y <= top() || tocOpen?.checked) {
        showBar();
        lastY = y;
      } else if (Math.abs(y - lastY) >= 8) {
        bar.classList?.toggle("is-hidden", y > lastY);
        lastY = y;
      }
      if (timer !== undefined) return;
      timer = setTimeout(() => { timer = undefined; track(); }, 120);
    }, { passive: true });
    window.addEventListener("pagehide", track);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") track();
    });
    if (toc) {
      toc.addEventListener("click", event => {
        const link = event.target?.closest?.("a[href]");
        if (!link) return;
        if (tocOpen) tocOpen.checked = false;
        const m = /^#p([1-9][0-9]*)$/.exec(link.getAttribute?.("href") || "");
        if (m) {
          event.preventDefault?.();
          jump(Number(m[1]));
        }
      });
    }
    if (backdrop && tocOpen) {
      backdrop.addEventListener("wheel", event => {
        if (tocOpen.checked) event.preventDefault();
      }, { passive: false });
    }
    if (toc && tocOpen) {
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
export const NAVIGATION_SCRIPT_HASH = "sha256-xNulRwOPXve8q6iJgwF3zE4nFQgITmKwPuZ7QSa+zHg=";
