import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Collapse,
  Progress,
  Segmented,
  Select,
  Slider,
  Space,
  Switch,
  Tabs,
  theme,
  Typography,
  Upload,
} from "antd";
import { InboxOutlined, MobileOutlined, DownloadOutlined } from "@ant-design/icons";
import { saveAs } from "file-saver";
import { convertPdf, type ConvertPdfConfig } from "../engine/convertPdf.js";
import { parsePageRanges } from "../engine/columnSplit.js";
import type { ConvertOptions } from "../engine/flags.js";
import type { EngineSource } from "../engine/protocol.js";
import {
  ColumnSplitEditor,
  DEFAULT_SPLIT_CONFIG,
  type ColumnSplitConfig,
} from "./ColumnSplitEditor.js";
import { zh, type Messages } from "./messages.js";

type ConvertFn = (input: Uint8Array, opts: ConvertOptions) => Promise<Uint8Array>;

export interface PdfToMobileProps {
  /** message dictionary (default: zh) */
  messages?: Messages;
  /** override the conversion function (tests inject a mock) */
  convert?: ConvertFn;
  /** config for the default convertPdf (worker factory, module URL) */
  engineConfig?: ConvertPdfConfig;
  /** show the built-in title/subtitle. Off when the host page provides its own hero. */
  showHeader?: boolean;
}

type Phase = "idle" | "busy" | "done" | "error";

/** Which description line to show for the currently-selected auto layout mode. */
const LAYOUT_DESC: Record<"magnify" | "hybrid" | "preserve" | "reflow", keyof Messages> = {
  magnify: "descMagnify",
  hybrid: "descHybrid",
  preserve: "descPreserve",
  reflow: "descReflow",
};

/** Bytes → "12.3 MB", for the engine download counter. */
const fmtMB = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

/**
 * Does the file carry a PDF header? The spec allows "%PDF-" anywhere in the
 * first 1024 bytes, so the whole head is searched rather than just its start.
 */
function hasPdfHeader(head: Uint8Array): boolean {
  const sig = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"
  outer: for (let i = 0; i + sig.length <= head.length; i++) {
    for (let j = 0; j < sig.length; j++) if (head[i + j] !== sig[j]) continue outer;
    return true;
  }
  return false;
}

export function PdfToMobile({ messages = zh, convert, engineConfig, showHeader = true }: PdfToMobileProps) {
  const t = useCallback((k: keyof Messages) => messages[k], [messages]);
  // The preview frame is the one place the converter paints its own surface, so it
  // takes its hairline and radius from the theme rather than raw values.
  const { token } = theme.useToken();

  const [file, setFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pct, setPct] = useState(0);
  const [engine, setEngine] = useState<{ loaded: number; total: number; source: EngineSource } | null>(null);
  const [errorKey, setErrorKey] = useState<
    "errEncrypted" | "errGeneric" | "errNoFile" | "errTooLarge" | "errNotPdf" | "errEngine" | null
  >(null);
  const [result, setResult] = useState<{ url: string; size: number; name: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [toolTab, setToolTab] = useState<"auto" | "split">("auto");
  const [layout, setLayout] = useState<"magnify" | "preserve" | "reflow" | "hybrid">("magnify");
  const [device, setDevice] = useState<"phone" | "tablet">("phone");
  const [columns, setColumns] = useState<1 | 2 | 3 | 4 | "auto">("auto");
  const [fontScale, setFontScale] = useState(1);
  const [trimMargins, setTrimMargins] = useState(true);
  const [splitConfig, setSplitConfig] = useState<ColumnSplitConfig>(DEFAULT_SPLIT_CONFIG);

  const effectiveLayout: ConvertOptions["layout"] = toolTab === "split" ? "split" : layout;

  const splitSkipError = useMemo(() => {
    if (toolTab !== "split") return false;
    try {
      parsePageRanges(splitConfig.skipPages);
      return false;
    } catch {
      return true;
    }
  }, [toolTab, splitConfig.skipPages]);

  const convertFn: ConvertFn = useMemo(
    () => convert ?? ((input, opts) => convertPdf(input, opts, engineConfig)),
    [convert, engineConfig],
  );

  // Track the live object URL so we can revoke it on unmount (avoids a blob leak
  // if the component unmounts while a result is shown). A conversion that is
  // still running when the host unmounts gets aborted with it.
  const resultUrlRef = useRef<string | null>(null);
  resultUrlRef.current = result?.url ?? null;
  const abortRef = useRef<AbortController | null>(null);
  // Why a running conversion stopped, so the catch can show the right notice.
  const abortNoticeRef = useRef<string | null>(null);
  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    },
    [],
  );

  const reset = () => {
    // A replaced/removed file must also stop the conversion started for the old one.
    abortRef.current?.abort();
    if (result) URL.revokeObjectURL(result.url);
    setResult(null);
    setPhase("idle");
    setPct(0);
    setEngine(null);
    setErrorKey(null);
    setNotice(null);
  };

  const onCancel = useCallback(() => {
    abortNoticeRef.current = t("cancelled");
    abortRef.current?.abort();
  }, [t]);

  /**
   * Any change to a conversion option invalidates what is on screen: a running
   * job is stopped and a finished result is cleared, so the download can never
   * be produced by settings other than the ones visible.
   */
  const changeSetting = (apply: () => void) => {
    apply();
    if (phase === "busy") {
      abortNoticeRef.current = t("settingsChangedBusy");
      abortRef.current?.abort();
    } else if (phase === "done" || result) {
      reset();
      setNotice(t("settingsChanged"));
    } else if (phase === "error") {
      // The failure belonged to the previous settings, so it goes away — but it
      // must not vanish silently, or the user loses the advice ("try another
      // file") exactly when they start acting on it.
      reset();
      setNotice(t("settingsChanged"));
    }
  };

  const onConvert = useCallback(async () => {
    if (!file) {
      setErrorKey("errNoFile");
      setPhase("error");
      return;
    }
    if (toolTab === "split" && splitSkipError) {
      return;
    }
    // 32-bit wasm heap is limited; reject oversized input before loading it in.
    if (file.size > 100 * 1024 * 1024) {
      setErrorKey("errTooLarge");
      setPhase("error");
      return;
    }
    const ac = new AbortController();
    abortRef.current = ac;
    abortNoticeRef.current = null;
    // React to the click straight away: the button must not look inert while
    // the file is being read, and a second click must not be able to start a
    // second conversion before this one has even begun.
    setPhase("busy");
    setPct(0);
    setEngine(null);
    setErrorKey(null);
    setNotice(null);
    try {
      // Reject a file that is not a PDF before the engine is even started: the
      // engine answers an unreadable document by retrying for ever, so the user
      // would otherwise sit in front of a spinner that never ends.
      const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
      if (!hasPdfHeader(head)) {
        setErrorKey("errNotPdf");
        setPhase("error");
        return;
      }
      const input = new Uint8Array(await file.arrayBuffer());
      const opts: ConvertOptions = {
        layout: effectiveLayout,
        device,
        columns,
        fontScale,
        trimMargins,
        ...(toolTab === "split" ? { split: splitConfig } : {}),
        signal: ac.signal,
        onEngineProgress: ({ loaded, total, source }) => setEngine({ loaded, total, source }),
        onProgress: ({ page, total }) =>
          setPct(total > 0 ? Math.min(99, Math.round((page / total) * 100)) : 0),
        onNotice: (code) => {
          if (code === "noTextLayerFallback") setNotice(t("noticeNoTextLayer"));
        },
      };
      const out = await convertFn(input, opts);
      setPct(100);
      const blob = new Blob([out as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const suffix =
        toolTab === "split" ? "-split.pdf" : device === "tablet" ? "-tablet.pdf" : "-mobile.pdf";
      const name = file.name.replace(/\.pdf$/i, "") + suffix;
      // Re-converting (e.g. after tweaking a layout option) replaces the result;
      // revoke the previous blob URL so it doesn't leak.
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      setResult({ url, size: out.byteLength, name });
      setPhase("done");
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        // The worker died with its half-fetched engine, so nothing partial stuck.
        const reason = abortNoticeRef.current;
        abortNoticeRef.current = null;
        setPhase("idle");
        setNotice(reason ?? t("cancelled"));
        return;
      }
      const msg = e instanceof Error ? e.message.toLowerCase() : "";
      if (/password|encrypt/.test(msg)) setErrorKey("errEncrypted");
      // The engine could not be brought up (no network, the host served the
      // wrong bytes). The document is fine, so say so instead of asking for
      // another file.
      else if (/engine load failed|engine download failed|failed to fetch|networkerror/.test(msg))
        setErrorKey("errEngine");
      else setErrorKey("errGeneric");
      setPhase("error");
    } finally {
      abortRef.current = null;
    }
  }, [file, toolTab, effectiveLayout, device, columns, fontScale, trimMargins, splitConfig, splitSkipError, convertFn, t]);

  // One status line while busy: engine bytes first (they dominate a first run),
  // then page progress.
  const statusLine =
    pct > 0
      ? `${t("converting")} ${pct}%`
      : !engine
        ? `${t("converting")}…`
        : engine.source === "cache"
          ? t("engineReadyFromCache")
          : engine.total > engine.loaded
            ? `${t("loadingEngine")} ${fmtMB(engine.loaded)} / ${fmtMB(engine.total)}`
            : `${t("loadingEngine")} ${fmtMB(engine.loaded)}`;

  return (
    <Card variant="borderless" className="rp-converter" style={{ margin: "0 auto" }}>
      <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
        {showHeader && (
          <div>
            <Typography.Title level={3} style={{ marginBottom: 4 }}>
              <MobileOutlined /> {t("title")}
            </Typography.Title>
            <Typography.Text type="secondary">{t("subtitle")}</Typography.Text>
          </div>
        )}

        <Upload.Dragger
          accept="application/pdf,.pdf"
          multiple={false}
          maxCount={1}
          beforeUpload={(f) => {
            setFile(f as unknown as File);
            reset();
            return false; // prevent auto-upload; we process locally
          }}
          onRemove={() => {
            setFile(null);
            reset();
          }}
        >
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">{t("dragHint")}</p>
          <p className="ant-upload-hint">{t("dragHintSub")}</p>
        </Upload.Dragger>

        <Tabs
          className="rp-mode-tabs"
          destroyOnHidden
          activeKey={toolTab}
          onChange={(k) => changeSetting(() => setToolTab(k as "auto" | "split"))}
          items={[
            {
              key: "auto",
              label: t("tabAuto"),
              children: (
                <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
                  <div>
                    <Space wrap align="center" className="rp-layout-row">
                      <Typography.Text strong>{t("layout")}</Typography.Text>
                      <Segmented
                        value={layout}
                        onChange={(v) =>
                          changeSetting(() =>
                            setLayout(v as "magnify" | "preserve" | "reflow" | "hybrid"),
                          )
                        }
                        options={[
                          { label: t("layoutMagnify"), value: "magnify" },
                          { label: t("layoutHybrid"), value: "hybrid" },
                          { label: t("layoutPreserve"), value: "preserve" },
                          { label: t("layoutReflow"), value: "reflow" },
                        ]}
                      />
                    </Space>
                    <Typography.Paragraph className="rp-desc" type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>
                      {t(LAYOUT_DESC[layout])}
                    </Typography.Paragraph>
                    <Typography.Paragraph className="rp-note" type="secondary" style={{ marginTop: 10, marginBottom: 0 }}>
                      {t("layoutComplexNote")}
                    </Typography.Paragraph>
                  </div>

                  <Collapse
                    ghost
                    items={[
                      {
                        key: "adv",
                        label: t("advanced"),
                        children: (
                          <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
                            <Space wrap>
                              <Typography.Text>{t("device")}</Typography.Text>
                              <Segmented
                                value={device}
                                onChange={(v) => changeSetting(() => setDevice(v as "phone" | "tablet"))}
                                options={[
                                  { label: t("devicePhone"), value: "phone" },
                                  { label: t("deviceTablet"), value: "tablet" },
                                ]}
                              />
                            </Space>
                            {layout === "reflow" && (
                              <>
                                <Space wrap>
                                  <Typography.Text>{t("columns")}</Typography.Text>
                                  <Select
                                    value={columns}
                                    style={{ width: 160 }}
                                    onChange={(v) => changeSetting(() => setColumns(v))}
                                    options={[
                                      { label: t("colAuto"), value: "auto" },
                                      { label: t("col1"), value: 1 },
                                      { label: t("col2"), value: 2 },
                                      { label: t("col3"), value: 3 },
                                      { label: t("col4"), value: 4 },
                                    ]}
                                  />
                                </Space>
                                <div>
                                  <Typography.Text>{t("fontScale")}: {fontScale.toFixed(1)}×</Typography.Text>
                                  <Slider
                                    min={0.6}
                                    max={2}
                                    step={0.1}
                                    value={fontScale}
                                    onChange={(v) => changeSetting(() => setFontScale(v))}
                                  />
                                </div>
                                <Space>
                                  <Switch checked={trimMargins} onChange={(v) => changeSetting(() => setTrimMargins(v))} />
                                  <Typography.Text>{t("trimMargins")}</Typography.Text>
                                </Space>
                              </>
                            )}
                          </Space>
                        ),
                      },
                    ]}
                  />
                </Space>
              ),
            },
            {
              key: "split",
              label: (
                <span className="rp-tab-label">
                  {t("layoutSplit")}
                  <span className="rp-tab-badge">{t("tabSplitTag")}</span>
                </span>
              ),
              children: (
                <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
                  <Typography.Paragraph className="rp-desc" type="secondary" style={{ margin: 0 }}>
                    {t("descSplit")}
                  </Typography.Paragraph>
                  <ColumnSplitEditor
                    file={file}
                    value={splitConfig}
                    onChange={(next) => changeSetting(() => setSplitConfig(next))}
                    messages={messages}
                  />
                </Space>
              ),
            },
          ]}
        />

        <div data-testid="convert-btn">
          <Button
            type="primary"
            size="large"
            block
            loading={phase === "busy"}
            onClick={onConvert}
            disabled={(!file && phase !== "error") || splitSkipError}
          >
            {phase === "busy"
              ? `${t("converting")}…`
              : toolTab === "split"
                ? t("splitConvert")
                : device === "tablet"
                  ? t("convertTablet")
                  : t("convert")}
          </Button>
        </div>

        {phase === "busy" && (
          <Space orientation="vertical" size="small" style={{ width: "100%" }}>
            <Typography.Text type="secondary" data-testid="status-line">
              {statusLine}
            </Typography.Text>
            {/* The bar counts pages, so it stays hidden until the first page
                lands — a 0% bar next to a download counter reads as stuck. */}
            {pct > 0 && <Progress percent={pct} status="active" />}
            <div data-testid="cancel-btn">
              <Button size="small" onClick={onCancel}>
                {t("cancel")}
              </Button>
            </div>
          </Space>
        )}

        {phase === "error" && errorKey && (
          <Alert type="error" showIcon title={t(errorKey)} />
        )}

        {notice && phase !== "busy" && <Alert type="info" showIcon title={notice} />}

        {phase === "done" && result && (
          <Card size="small" title={t("resultTitle")}>
            <Space orientation="vertical" style={{ width: "100%" }} size="middle">
              <iframe
                title={t("previewTitle")}
                src={result.url}
                className="rp-preview"
                style={{
                  width: "100%",
                  height: 420,
                  border: `1px solid ${token.colorBorderSecondary}`,
                  borderRadius: token.borderRadiusSM,
                }}
              />
              <div data-testid="download-btn">
                <Button
                  type="primary"
                  icon={<DownloadOutlined />}
                  onClick={() => saveAs(result.url, result.name)}
                >
                  {toolTab === "split"
                    ? t("splitDownload")
                    : device === "tablet"
                      ? t("downloadTablet")
                      : t("download")}{" "}
                  (
                {result.size >= 1024 * 1024
                  ? `${(result.size / 1024 / 1024).toFixed(1)} MB`
                  : `${Math.max(1, Math.round(result.size / 1024))} KB`}
                )
                </Button>
              </div>
            </Space>
          </Card>
        )}

        <span className="rp-priv"><i className="r" />{t("privacy")}</span>
      </Space>
    </Card>
  );
}

export default PdfToMobile;
