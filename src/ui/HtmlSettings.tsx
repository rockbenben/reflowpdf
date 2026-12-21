import { Input, InputNumber, Segmented, Slider, Switch, Typography } from "antd";
import { FileTextOutlined, FileZipOutlined } from "@ant-design/icons";
import { validHtmlPageRange } from "../engine/htmlPageRange.js";
import type { HtmlOptions } from "../engine/pdfToHtml.js";
import type { Messages } from "./messages.js";

export const defaultHtml: HtmlOptions = {
  format: "avif", width: 1200, quality: 50, bookmarks: true, zip: false,
};

export function HtmlSettings({ value, messages: m, disabled = false, onChange }: {
  value: HtmlOptions;
  messages: Messages;
  disabled?: boolean;
  onChange: (opts: HtmlOptions) => void;
}) {
  const rangeValid = validHtmlPageRange(value.pageRange ?? "");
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
      <div className="rp-setting">
        <label htmlFor="rp-html-page-range">{m.htmlPageRange}</label>
        <Input id="rp-html-page-range" value={value.pageRange ?? ""} disabled={disabled}
          dir="ltr" placeholder="10–20" aria-invalid={!rangeValid}
          aria-describedby="rp-html-range-hint" status={rangeValid ? undefined : "error"}
          onChange={(event) => update({ pageRange: event.target.value })} />
        <span id="rp-html-range-hint" className="rp-note">{rangeValid ? m.htmlRangeHint : m.htmlRangeError}</span>
      </div>
      <div className="rp-html-footer">
        <label className="rp-switch">
          <Switch checked={value.bookmarks} aria-label={m.htmlBookmarks} onChange={(bookmarks) => update({ bookmarks })} />
          {m.htmlBookmarks}
        </label>
      </div>
    </div>
  );
}
