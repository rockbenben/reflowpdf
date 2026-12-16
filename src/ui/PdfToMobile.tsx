import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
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
  Typography,
  Upload,
} from "antd";
import {
  CheckCircleFilled,
  DeleteOutlined,
  DownloadOutlined,
  ExportOutlined,
  FileTextOutlined,
  FilePdfOutlined,
  MobileOutlined,
  SwapOutlined,
} from "@ant-design/icons";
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
import { ModeDiagram, type ModeDiagramKind } from "./ModeDiagram.js";
import { formatMessage, zh, type Messages } from "./messages.js";
import { defaultHtml, HtmlSettings } from "./HtmlSettings.js";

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
type AutoLayout = "magnify" | "hybrid" | "preserve" | "reflow";

/** Which description line to show for the currently-selected auto layout mode. */
const LAYOUT_DESC: Record<AutoLayout, keyof Messages> = {
  magnify: "descMagnify",
  hybrid: "descHybrid",
  preserve: "descPreserve",
  reflow: "descReflow",
};

const LAYOUT_OPTIONS: Array<{
  value: AutoLayout;
  titleKey: keyof Messages;
  tagKey: keyof Messages;
  diagram: Exclude<ModeDiagramKind, "dropzone">;
  recommended?: boolean;
}> = [
  { value: "magnify", titleKey: "layoutMagnify", tagKey: "modeTagMagnify", diagram: "magnify", recommended: true },
  { value: "hybrid", titleKey: "layoutHybrid", tagKey: "modeTagHybrid", diagram: "hybrid" },
  { value: "preserve", titleKey: "layoutPreserve", tagKey: "modeTagPreserve", diagram: "preserve" },
  { value: "reflow", titleKey: "layoutReflow", tagKey: "modeTagReflow", diagram: "reflow" },
];

/** Bytes → "12.3 MB", for the engine download counter. */
const fmtMB = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

/** Bytes → "273 KB" or "2.4 MB", for file & output size badges. */
const fmtFileSize = (n: number) =>
  n >= 1024 * 1024
    ? `${(n / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(n / 1024))} KB`;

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

  const [original, setOriginal] = useState<File | null>(null);
  const [htmlSource, setHtmlSource] = useState<File | null>(null);
  const file = htmlSource ?? original;
  const [dragOverBar, setDragOverBar] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pct, setPct] = useState(0);
  const [engine, setEngine] = useState<{ loaded: number; total: number; source: EngineSource } | null>(null);
  const [errorKey, setErrorKey] = useState<
    "errEncrypted" | "errGeneric" | "errNoFile" | "errTooLarge" | "errNotPdf" | "errEngine" | null
  >(null);
  const [result, setResult] = useState<{ url: string; blob: Blob; name: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [toolTab, setToolTab] = useState<"auto" | "split" | "html">("auto");
  const [html, setHtml] = useState(defaultHtml);
  const htmlFormat = html.zip ? "ZIP" : "HTML";
  const isZip = toolTab === "html" && html.zip;
  const [layout, setLayout] = useState<AutoLayout>("magnify");
  const [device, setDevice] = useState<"phone" | "tablet">("phone");
  const [columns, setColumns] = useState<1 | 2 | 4 | "auto">("auto");
  const [fontScale, setFontScale] = useState(1);
  const [trimMargins, setTrimMargins] = useState(true);
  const [advOpen, setAdvOpen] = useState(false);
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

  const reset = useCallback(() => {
    // A replaced/removed file must also stop the conversion started for the old one.
    abortRef.current?.abort();
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    setResult(null);
    setPhase("idle");
    setPct(0);
    setEngine(null);
    setErrorKey(null);
    setNotice(null);
  }, []);

  const handlePickFile = useCallback(
    (picked: File) => {
      setOriginal(picked);
      setHtmlSource(null);
      setDragOverBar(false);
      reset();
      return false; // prevent auto-upload; we process locally
    },
    [reset],
  );

  const handleRemoveFile = useCallback(() => {
    setOriginal(null);
    setHtmlSource(null);
    setDragOverBar(false);
    reset();
  }, [reset]);

  const handleFileBarDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setDragOverBar(false);
      const dropped = e.dataTransfer?.files?.[0];
      if (dropped) handlePickFile(dropped);
    },
    [handlePickFile],
  );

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

  const onConvert = useCallback(async (generated?: File) => {
    // The result shortcut starts immediately, before React renders the HTML tab.
    const source = generated ?? file;
    const toHtml = !!generated || toolTab === "html";
    if (!source) {
      setErrorKey("errNoFile");
      setPhase("error");
      return;
    }
    if (toolTab === "split" && splitSkipError) {
      return;
    }
    // 32-bit wasm heap is limited; reject oversized input before loading it in.
    if (source.size > 100 * 1024 * 1024) {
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
      const head = new Uint8Array(await source.slice(0, 1024).arrayBuffer());
      ac.signal.throwIfAborted();
      if (!hasPdfHeader(head)) {
        setErrorKey("errNotPdf");
        setPhase("error");
        return;
      }
      const input = new Uint8Array(await source.arrayBuffer());
      ac.signal.throwIfAborted();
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
      const base = source.name.replace(/\.pdf$/i, "");
      const blob = toHtml
        ? await (await import("../engine/pdfToHtml.js")).pdfToHtml(
            input, html, base, t("htmlToc"), ac.signal,
            (page, total) => opts.onProgress?.({ page, total }),
          )
        : new Blob([await convertFn(input, opts) as BlobPart], { type: "application/pdf" });
      ac.signal.throwIfAborted();
      setPct(100);
      const url = URL.createObjectURL(blob);
      const suffix =
        toHtml ? (html.zip ? ".zip" : ".html") :
        toolTab === "split" ? "-split.pdf" : device === "tablet" ? "-tablet.pdf" : "-mobile.pdf";
      const name = base + suffix;
      // Re-converting (e.g. after tweaking a layout option) replaces the result;
      // revoke the previous blob URL so it doesn't leak.
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      setResult({ url, blob, name });
      setPhase("done");
    } catch (e) {
      if (abortRef.current !== ac) return;
      if (ac.signal.aborted || (e instanceof DOMException && e.name === "AbortError")) {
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
      if (abortRef.current === ac) abortRef.current = null;
    }
  }, [file, toolTab, html, effectiveLayout, device, columns, fontScale, trimMargins, splitConfig, splitSkipError, convertFn, t]);

  // One status line while busy: engine bytes first (they dominate a first run),
  // then page progress.
  const statusLine =
    pct > 0
      ? formatMessage(t("convertingPct"), { pct })
      : !engine
        ? `${t("converting")}…`
        : engine.source === "cache"
          ? t("engineReadyFromCache")
          : engine.total > engine.loaded
            ? formatMessage(t("loadingEngineProgress"), {
                loaded: fmtMB(engine.loaded),
                total: fmtMB(engine.total),
              })
            : formatMessage(t("loadingEngineLoaded"), { loaded: fmtMB(engine.loaded) });

  return (
    <Card variant="borderless" className="rp-converter">
      <div className="rp-stack">
        {showHeader && (
          <div className="rp-embedded-header">
            <Typography.Title level={3} className="rp-embedded-title">
              <MobileOutlined /> {t("title")}
            </Typography.Title>
            <Typography.Text type="secondary">{t("subtitle")}</Typography.Text>
          </div>
        )}

        <div className="rp-file-zone">
          {!file ? (
            <Upload.Dragger
              className="rp-dragger"
              accept="application/pdf,.pdf"
              multiple={false}
              maxCount={1}
              showUploadList={false}
              beforeUpload={(f) => handlePickFile(f as unknown as File)}
            >
              <div className="rp-drop-inner">
                <ModeDiagram kind="dropzone" />
                <p className="ant-upload-text">{t("dragHint")}</p>
                <p className="ant-upload-hint">{t("dragHintSub")}</p>
              </div>
            </Upload.Dragger>
          ) : (
            <div
              className={`rp-file-bar${dragOverBar ? " is-drag-over" : ""}`}
              data-testid="active-file-bar"
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverBar(true);
              }}
              onDragLeave={() => setDragOverBar(false)}
              onDrop={handleFileBarDrop}
            >
              <div className="rp-file-meta">
                <span className="rp-file-icon" aria-hidden="true">
                  <FilePdfOutlined />
                </span>
                <span className="rp-file-name" dir="ltr" title={file.name}>
                  {file.name}
                </span>
                <span className="rp-file-size" dir="ltr">
                  {fmtFileSize(file.size)}
                </span>
              </div>
              <div className="rp-file-actions">
                {htmlSource && (
                  <Button size="small" icon={<DownloadOutlined />}
                    aria-label={formatMessage(t("htmlDownload"), { format: "PDF" })}
                    onClick={() => saveAs(htmlSource, htmlSource.name)}>
                    PDF
                  </Button>
                )}
                <Upload
                  accept="application/pdf,.pdf"
                  multiple={false}
                  maxCount={1}
                  showUploadList={false}
                  beforeUpload={(f) => handlePickFile(f as unknown as File)}
                >
                  <Button size="small" icon={<SwapOutlined />}>
                    {t("replaceFile")}
                  </Button>
                </Upload>
                <Button
                  size="small"
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={handleRemoveFile}
                >
                  {t("removeFile")}
                </Button>
              </div>
            </div>
          )}
        </div>

        <Tabs
          className="rp-mode-tabs"
          destroyOnHidden
          activeKey={toolTab}
          onChange={(k) => changeSetting(() => {
            setHtmlSource(null);
            setToolTab(k as typeof toolTab);
          })}
          items={[
            {
              key: "auto",
              label: (
                <span className="rp-tab-item">
                  <span className="rp-tab-title">{t("tabAuto")}</span>
                  <span className="rp-tab-sub">{t("tabAutoSub")}</span>
                </span>
              ),
              children: (
                <div className="rp-tab-body">
                  <div className="rp-layout-section">
                    <Typography.Text strong className="rp-section-label">
                      {t("layout")}
                    </Typography.Text>
                    <Segmented
                      block
                      className="rp-mode-cards"
                      value={layout}
                      onChange={(v) => changeSetting(() => setLayout(v as AutoLayout))}
                      options={LAYOUT_OPTIONS.map((opt) => ({
                        value: opt.value,
                        label: (
                          <div className="rp-mode-card">
                            <ModeDiagram kind={opt.diagram} />
                            <div className="rp-mode-card-head">
                              <span className="rp-mode-card-title">{t(opt.titleKey)}</span>
                              {opt.recommended && (
                                <span className="rp-mode-rec">{t("recommended")}</span>
                              )}
                            </div>
                            <span className="rp-mode-card-tag">{t(opt.tagKey)}</span>
                          </div>
                        ),
                      }))}
                    />
                    <div className="rp-mode-detail">
                      <Typography.Paragraph className="rp-desc" type="secondary">
                        {t(LAYOUT_DESC[layout])}
                      </Typography.Paragraph>
                      <Typography.Paragraph className="rp-note" type="secondary">
                        {t("autoEngineNote")}
                      </Typography.Paragraph>
                    </div>
                  </div>

                  <Collapse
                    ghost
                    className="rp-advanced-collapse"
                    activeKey={advOpen ? ["adv"] : []}
                    onChange={(keys) =>
                      setAdvOpen(Array.isArray(keys) ? keys.includes("adv") : keys === "adv")
                    }
                    items={[
                      {
                        key: "adv",
                        label: t("advanced"),
                        extra: !advOpen ? (
                          <span className="rp-adv-summary">
                            {device === "tablet" ? t("deviceTablet") : t("devicePhone")}
                          </span>
                        ) : undefined,
                        children: (
                          <div className="rp-adv-body">
                            <Space wrap align="center">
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
                              <div className="rp-reflow-knobs">
                                <Space wrap align="center">
                                  <Typography.Text>{t("columns")}</Typography.Text>
                                  <Select
                                    value={columns}
                                    className="rp-col-select"
                                    onChange={(v) => changeSetting(() => setColumns(v))}
                                    options={[
                                      { label: t("colAuto"), value: "auto" },
                                      { label: t("col1"), value: 1 },
                                      { label: t("col2"), value: 2 },
                                      { label: t("col4"), value: 4 },
                                    ]}
                                  />
                                </Space>
                                <div className="rp-font-slider">
                                  <Typography.Text>
                                    {formatMessage(t("fontScaleValue"), { scale: fontScale.toFixed(1) })}
                                  </Typography.Text>
                                  <Slider
                                    min={0.6}
                                    max={2}
                                    step={0.1}
                                    value={fontScale}
                                    onChange={(v) => changeSetting(() => setFontScale(v))}
                                  />
                                </div>
                                <Space align="center">
                                  <Switch
                                    checked={trimMargins}
                                    onChange={(v) => changeSetting(() => setTrimMargins(v))}
                                  />
                                  <Typography.Text>{t("trimMargins")}</Typography.Text>
                                </Space>
                              </div>
                            )}
                          </div>
                        ),
                      },
                    ]}
                  />
                </div>
              ),
            },
            {
              key: "split",
              label: (
                <span className="rp-tab-item">
                  <span className="rp-tab-label">
                    <span>{t("layoutSplit")}</span>
                    <span className="rp-tab-badge">{t("tabSplitTag")}</span>
                  </span>
                  <span className="rp-tab-sub">{t("tabSplitSub")}</span>
                </span>
              ),
              children: (
                <div className="rp-tab-body">
                  <div className="rp-mode-detail">
                    <Typography.Paragraph className="rp-desc" type="secondary">
                      {t("descSplit")}
                    </Typography.Paragraph>
                  </div>
                  <ColumnSplitEditor
                    file={file}
                    value={splitConfig}
                    converting={phase === "busy"}
                    onChange={(next) => changeSetting(() => setSplitConfig(next))}
                    messages={messages}
                  />
                </div>
              ),
            },
            {
              key: "html",
              label: (
                <span className="rp-tab-item">
                  <span className="rp-tab-title">{t("tabHtml")}</span>
                  <span className="rp-tab-sub">AVIF · WebP · JPEG</span>
                </span>
              ),
              children: <HtmlSettings value={html} messages={messages}
                onChange={(next) => changeSetting(() => setHtml(next))} />,
            },
          ]}
        />

        <div data-testid="convert-btn" className="rp-cta-wrap">
          <Button
            type="primary"
            size="large"
            block
            loading={phase === "busy"}
            onClick={() => onConvert()}
            disabled={(!file && phase !== "error") || splitSkipError}
          >
            {phase === "busy"
              ? `${t("converting")}…`
              : toolTab === "html"
                ? formatMessage(t("htmlExport"), { format: htmlFormat })
              : toolTab === "split"
                ? t("splitConvert")
                : device === "tablet"
                  ? t("convertTablet")
                  : t("convert")}
          </Button>
        </div>

        {phase === "busy" && (
          <div className="rp-busy-card">
            <div className="rp-busy-row">
              <Typography.Text type="secondary" data-testid="status-line">
                {statusLine}
              </Typography.Text>
              <div data-testid="cancel-btn">
                <Button size="small" onClick={onCancel}>
                  {t("cancel")}
                </Button>
              </div>
            </div>
            {/* The bar counts pages, so it stays hidden until the first page
                lands — a 0% bar next to a download counter reads as stuck. */}
            {pct > 0 && <Progress percent={pct} status="active" />}
          </div>
        )}

        {phase === "error" && errorKey && (
          <Alert type="error" showIcon title={t(errorKey)} />
        )}

        {notice && phase !== "busy" && <Alert type="info" showIcon title={notice} />}

        {phase === "done" && result && (
          <div className="rp-result-card">
            <div className="rp-result-head">
              <div className="rp-result-info">
                <CheckCircleFilled className="rp-result-check" />
                <div>
                  <div className="rp-result-title">{t("resultTitle")}</div>
                  <div className="rp-result-sub" dir="ltr">
                    {result.name} · {fmtFileSize(result.blob.size)}
                  </div>
                </div>
              </div>
              <div className="rp-result-actions">
                {!isZip && <Button
                  icon={<ExportOutlined />}
                  href={result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t("openPreview")}
                </Button>}
                {toolTab !== "html" && (
                  <Button
                    icon={<FileTextOutlined />}
                    onClick={() => {
                      const pdf = new File([result.blob], result.name, { type: "application/pdf" });
                      reset();
                      setHtmlSource(pdf);
                      setToolTab("html");
                      void onConvert(pdf);
                    }}
                  >
                    {formatMessage(t("htmlExport"), { format: html.zip ? "HTML (ZIP)" : "HTML" })}
                  </Button>
                )}
                <div data-testid="download-btn">
                  <Button
                    type="primary"
                    icon={<DownloadOutlined />}
                    onClick={() => saveAs(result.url, result.name)}
                  >
                    {toolTab === "html"
                      ? formatMessage(t("htmlDownload"), { format: htmlFormat })
                      : toolTab === "split"
                      ? t("splitDownload")
                      : device === "tablet"
                        ? t("downloadTablet")
                        : t("download")}{" "}
                    ({fmtFileSize(result.blob.size)})
                  </Button>
                </div>
              </div>
            </div>
            {!isZip && <iframe
              title={toolTab === "html" ? t("tabHtml") : t("previewTitle")}
              sandbox={toolTab === "html" ? "" : undefined}
              src={result.url}
              className="rp-preview"
            />}
          </div>
        )}
      </div>
    </Card>
  );
}

export default PdfToMobile;
