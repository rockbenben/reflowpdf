import { InputNumber, Segmented, Slider, Space, Switch, Typography } from "antd";
import type { HtmlOptions } from "../engine/pdfToHtml.js";
import type { Messages } from "./messages.js";

export const defaultHtml: HtmlOptions = {
  format: "avif", width: 1200, quality: 50, bookmarks: true, zip: false,
};

export function HtmlSettings({ value, messages: m, onChange }: {
  value: HtmlOptions;
  messages: Messages;
  onChange: (opts: HtmlOptions) => void;
}) {
  const update = (patch: Partial<HtmlOptions>) => onChange({ ...value, ...patch });
  return (
    <div className="rp-tab-body">
      <Typography.Text type="secondary">{m.htmlDesc}</Typography.Text>
      <Space wrap>
        <Typography.Text strong>{m.htmlFormat}</Typography.Text>
        <Segmented<HtmlOptions["format"]> value={value.format} onChange={(format) => update({ format })}
          options={[
            { label: "AVIF", value: "avif" },
            { label: "WebP", value: "webp" },
            { label: "JPEG", value: "jpeg" },
          ]} />
      </Space>
      <Space wrap>
        <Typography.Text strong>{m.htmlWidth}</Typography.Text>
        <Segmented value={value.width} options={[800, 1200, 1600]} onChange={(width) => update({ width })} />
        <InputNumber aria-label={m.htmlWidth} min={320} max={3200} precision={0} suffix="px"
          value={value.width} onChange={(width) => { if (width) update({ width }); }} />
      </Space>
      <div>
        <Typography.Text strong>{m.htmlQuality} · {value.quality}</Typography.Text>
        <Slider min={1} max={100} value={value.quality} aria-label={m.htmlQuality}
          onChange={(quality) => update({ quality })} />
      </div>
      <Space wrap size="large">
        <Segmented value={value.zip ? "zip" : "html"} onChange={(v) => update({ zip: v === "zip" })}
          options={[{ label: m.htmlSingle, value: "html" }, { label: "ZIP", value: "zip" }]} />
        <Space>
          <Switch checked={value.bookmarks} aria-label={m.htmlToc} onChange={(bookmarks) => update({ bookmarks })} />
          {m.htmlToc}
        </Space>
      </Space>
      {value.zip && <Typography.Text type="secondary">{m.htmlUnzip}</Typography.Text>}
    </div>
  );
}
