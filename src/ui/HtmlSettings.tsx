import { useId } from "react";
import { Input, InputNumber, Segmented, Slider, Switch, Typography } from "antd";
import { ExclamationCircleFilled, FileTextOutlined, FileZipOutlined } from "@ant-design/icons";
import { countHtmlPages, validHtmlPageRange } from "../engine/htmlPageRange.js";
import type { HtmlOptions } from "../engine/pdfToHtml.js";
import type { Messages } from "./messages.js";

export const defaultHtml: HtmlOptions = {
  format: "avif", width: 1200, quality: 50, bookmarks: true, zip: false,
};

export function HtmlSettings({ value, messages: m, disabled = false, rangeError = false, onChange }: {
  value: HtmlOptions;
  messages: Messages;
  disabled?: boolean;
  rangeError?: boolean;
  onChange: (opts: HtmlOptions) => void;
}) {
  const id = useId();
  const rangeId = `${id}-range`;
  const hintId = `${id}-range-hint`;
  const rangeValid = validHtmlPageRange(value.pageRange ?? "");
  const selectedPages = rangeValid ? countHtmlPages(value.pageRange ?? "") : null;
  const inputInvalid = !rangeValid || rangeError;
  const update = (patch: Partial<HtmlOptions>) => onChange({ ...value, ...patch });
  const presets = [[40, m.htmlSmall], [50, m.htmlBalanced], [65, m.htmlSharp]] as const;
  return (
    <div className="rp-tab-body">
      <Typography.Paragraph className="rp-desc" type="secondary">{m.htmlDesc}</Typography.Paragraph>
      <div className="rp-html-grid">
        <div className="rp-setting">
          <span>{m.htmlFormat}</span>
          <Segmented<HtmlOptions["format"]> block aria-label={m.htmlFormat}
            value={value.format} onChange={(format) => update({ format })}
            options={[
              { label: "AVIF", value: "avif" },
              { label: "WebP", value: "webp" },
              { label: "JPEG", value: "jpeg" },
            ]} />
          <span className="rp-note">{m.htmlFormats}</span>
        </div>
        <div className="rp-setting">
          <span>{m.htmlQuality}</span>
          <div className="rp-quality" role="group" aria-label={m.htmlQuality}>
            {presets.map(([quality, label]) => (
              <button key={quality} type="button" disabled={disabled} aria-pressed={quality === value.quality}
                onClick={() => { if (quality !== value.quality) update({ quality }); }}>{label}</button>
            ))}
          </div>
          <div className="rp-setting-row">
            <Slider min={1} max={100} value={value.quality} aria-label={m.htmlQuality}
              onChange={(quality) => update({ quality })} />
            <InputNumber aria-label={m.htmlQuality} min={1} max={100} precision={0}
              value={value.quality} onChange={(quality) => { if (quality) update({ quality }); }} />
          </div>
        </div>
        <div className="rp-setting">
          <span>{m.htmlWidth}</span>
          <div className="rp-setting-row">
            <Segmented block aria-label={m.htmlWidth} value={value.width} options={[800, 1200, 1600]}
              onChange={(width) => update({ width })} />
            <InputNumber aria-label={m.htmlWidth} min={320} max={3200} precision={0} suffix="px"
              value={value.width} onChange={(width) => { if (width) update({ width }); }} />
          </div>
        </div>
        <div className="rp-setting">
          <span>{m.htmlOutput}</span>
          <Segmented block aria-label={m.htmlOutput} value={value.zip ? "zip" : "html"}
            onChange={(v) => update({ zip: v === "zip" })}
            options={[
              { icon: <FileTextOutlined />, label: m.htmlSingle, value: "html" },
              { icon: <FileZipOutlined />, label: "ZIP", value: "zip" },
            ]} />
          <span className="rp-note">{m.htmlZipHint} {value.zip && m.htmlUnzip}</span>
        </div>
      </div>
      <div className="rp-html-footer">
        <div className="rp-setting rp-html-range">
          <div className="rp-setting-head">
            <label htmlFor={rangeId}>{m.htmlPageRange}</label>
            {selectedPages !== null && (
              <span className="rp-range-count" dir="ltr">
                {m.htmlPages} {selectedPages}
              </span>
            )}
          </div>
          <Input
            id={rangeId}
            className="rp-range-input"
            value={value.pageRange ?? ""}
            disabled={disabled}
            allowClear
            dir="ltr"
            placeholder="10-20"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={inputInvalid}
            aria-describedby={hintId}
            status={inputInvalid ? "error" : undefined}
            onChange={(event) => update({ pageRange: event.target.value })}
          />
          <span
            id={hintId}
            className={`rp-note${!rangeValid ? " is-error" : ""}`}
            role={!rangeValid ? "alert" : undefined}
          >
            {!rangeValid && <ExclamationCircleFilled aria-hidden="true" />}
            <span>{rangeValid ? m.htmlRangeHint : m.htmlRangeError}</span>
          </span>
        </div>
        <label className="rp-switch rp-html-bookmarks">
          <Switch checked={value.bookmarks} aria-label={m.htmlBookmarks} onChange={(bookmarks) => update({ bookmarks })} />
          <span>{m.htmlBookmarks}</span>
        </label>
      </div>
    </div>
  );
}
