import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
} from "react";
import { Button, Drawer, Input, type InputRef } from "antd";
import { CheckOutlined, DownOutlined, TranslationOutlined } from "@ant-design/icons";
import { LOCALES, buildLocalePath, getLocaleMeta, type LocaleCode } from "./localeRouting.js";

const MOBILE_MEDIA_QUERY = "(max-width: 767px)";

function subscribeMobileQuery(onChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const query = window.matchMedia(MOBILE_MEDIA_QUERY);
  query.addEventListener?.("change", onChange);
  return () => query.removeEventListener?.("change", onChange);
}

function getIsMobileSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

export interface LanguageSelectorLabels {
  selectLanguage: string;
  searchLanguage: string;
  noMatch: string;
}

export interface LanguageSelectorProps {
  currentLocale: LocaleCode;
  basePath: string;
  labels: LanguageSelectorLabels;
  onSelect: (code: LocaleCode, href: string) => void;
}

/**
 * Responsive locale switcher: CSS-anchored 3-column search popover on desktop
 * and bottom drawer on narrow viewports, using semantic locale anchor links.
 */
export function LanguageSelector({
  currentLocale,
  basePath,
  labels,
  onSelect,
}: LanguageSelectorProps) {
  const isMobile = useSyncExternalStore(subscribeMobileQuery, getIsMobileSnapshot, () => false);
  const [open, setOpen] = useState(false);
  const [urlSuffix, setUrlSuffix] = useState("");
  const [query, setQuery] = useState("");

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLAnchorElement | HTMLButtonElement | null>(null);
  const searchInputRef = useRef<InputRef | null>(null);

  const currentMeta = getLocaleMeta(currentLocale);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setQuery("");
  }, []);

  const filteredLocales = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LOCALES;
    return LOCALES.filter(
      (item) =>
        item.nativeName.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.hreflang.toLowerCase().includes(q) ||
        item.htmlLang.toLowerCase().includes(q),
    );
  }, [query]);

  // Focus search input when opening the desktop popover; skip on mobile so the
  // virtual keyboard does not immediately cover the language list.
  useEffect(() => {
    if (!open || isMobile) return;
    searchInputRef.current?.focus({ preventScroll: true });
  }, [open, isMobile]);

  useEffect(() => {
    if (!open || isMobile) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        closeMenu();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeMenu();
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, isMobile, closeMenu]);

  const listContent = (
    <>
      <Input
        ref={searchInputRef}
        allowClear
        className="rp-lang-search"
        aria-label={labels.searchLanguage}
        placeholder={labels.searchLanguage}
        prefix={<TranslationOutlined aria-hidden="true" />}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="rp-lang-scroll">
        <div className="rp-lang-grid">
          {filteredLocales.map((item) => {
            const href = buildLocalePath(basePath, item.code) + urlSuffix;
            const isCurrent = item.code === currentLocale;
            return (
              <Button
                key={item.code}
                block
                size={isMobile ? "middle" : "small"}
                type={isCurrent ? "primary" : "text"}
                className={`rp-lang-option${isCurrent ? " is-active" : ""}`}
                href={href}
                hrefLang={item.hreflang}
                lang={item.htmlLang}
                aria-current={isCurrent ? "page" : undefined}
                onClick={(e: MouseEvent<HTMLElement>) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  closeMenu();
                  if (!isCurrent) onSelect(item.code, href);
                }}
              >
                <span className="rp-lang-option-text">
                  <span className="rp-lang-option-name" dir={item.dir}>
                    {item.nativeName}
                  </span>
                  <span className="rp-lang-option-code" dir="ltr">
                    {item.code}
                  </span>
                </span>
                {isCurrent && <CheckOutlined className="rp-lang-option-check" aria-hidden="true" />}
              </Button>
            );
          })}
        </div>
        {filteredLocales.length === 0 && (
          <div className="rp-lang-empty" role="status">
            {labels.noMatch}
          </div>
        )}
      </div>
    </>
  );

  return (
    <>
      <div className="rp-lang-wrap" ref={wrapRef}>
        <Button
          ref={triggerRef}
          size="small"
          className="rp-lang-btn"
          icon={<TranslationOutlined aria-hidden="true" />}
          aria-label={`${currentMeta.nativeName} · ${labels.selectLanguage}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => {
            if (open) return closeMenu();
            setUrlSuffix(window.location.search + window.location.hash);
            setOpen(true);
          }}
        >
          <span className="rp-lang-label">{currentMeta.nativeName}</span>
          <DownOutlined className="rp-lang-caret" aria-hidden="true" />
        </Button>

        {!isMobile && open && (
          <div className="rp-lang-panel" role="dialog" aria-label={labels.selectLanguage}>
            {listContent}
          </div>
        )}
      </div>

      {isMobile && (
        <Drawer
          title={labels.selectLanguage}
          placement="bottom"
          open={open}
          onClose={closeMenu}
          size="min(520px, 78vh)"
          destroyOnHidden
          rootClassName="rp-lang-drawer"
          classNames={{ section: "rp-lang-drawer-section", body: "rp-lang-drawer-body" }}
        >
          {listContent}
        </Drawer>
      )}
    </>
  );
}
