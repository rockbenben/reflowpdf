import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import {
  Alert,
  Button,
  Card,
  ConfigProvider,
  Segmented,
  Slider,
  Switch,
  Tabs,
  Typography,
  Upload,
} from "antd";
import {
  CheckCircleFilled,
  CloseCircleFilled,
  CloseOutlined,
  DeleteOutlined,
  DownloadOutlined,
  ExclamationCircleFilled,
  ExportOutlined,
  FileTextOutlined,
  FilePdfOutlined,
  InfoCircleOutlined,
  LoadingOutlined,
  MinusCircleOutlined,
  MobileOutlined,
  TabletOutlined,
  FolderOpenOutlined,
  SafetyCertificateOutlined,
  ScissorOutlined,
  FileZipOutlined,
  SwapOutlined,
} from "@ant-design/icons";
import { saveAs } from "file-saver";
import { convertPdf, type ConvertPdfConfig } from "../engine/convertPdf.js";
import { HtmlPageRangeError, validHtmlPageRange } from "../engine/htmlPageRange.js";
import { parsePageRanges } from "../engine/columnSplit.js";
import type { ConvertOptions } from "../engine/flags.js";
import type { EngineSource } from "../engine/protocol.js";
import {
  ColumnSplitEditor,
  DEFAULT_SPLIT_CONFIG,
  type ColumnSplitConfig,
} from "./ColumnSplitEditor.js";
import { ModeDiagram } from "./ModeDiagram.js";
import { formatMessage, zh, type Messages } from "./messages.js";
import { loadPreferences, reusableSplit, savePreferences, type Preferences } from "./preferences.js";
import { batchArchive, BATCH_ARCHIVE_NAME, getArchivePicker, runBatch, uniqueBatchName, writeBatchArchive, type BatchEntry } from "./batch.js";
import type { ReaderLanguages } from "../engine/pdfToHtml.js";
import type { LocaleCode } from "./localeRouting.js";
import { defaultHtml, HtmlSettings } from "./HtmlSettings.js";

type ConvertFn = (input: Uint8Array, opts: ConvertOptions) => Promise<Uint8Array>;

export interface PdfToMobileProps {
  /** message dictionary (default: zh) */
  messages?: Messages;
  /** active site locale, used as the offline reader’s initial language */
  locale?: LocaleCode;
  /** override the conversion function (tests inject a mock) */
  convert?: ConvertFn;
  /** config for the default convertPdf (worker factory, module URL) */
  engineConfig?: ConvertPdfConfig;
  /** show the built-in title/subtitle. Off when the host page provides its own hero. */
  showHeader?: boolean;
  uploadTitle?: string;
}

type Phase = "idle" | "busy" | "done" | "error";
type ConversionError = "errEncrypted" | "errGeneric" | "errNoFile" | "errTooLarge" | "errNotPdf" | "errEngine" | "htmlRangeError";
type Output = { blob: Blob; name: string; pages?: number; noTextLayerFallback: boolean };
class InputError extends Error {
  constructor(readonly code: ConversionError) { super(code); }
}
function classifyError(error: unknown): ConversionError {
  if (error instanceof HtmlPageRangeError) return "htmlRangeError";
  if (error instanceof InputError) return error.code;
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (/password|encrypt/.test(message)) return "errEncrypted";
  if (/engine load failed|engine download failed|failed to fetch|networkerror/.test(message)) return "errEngine";
  return "errGeneric";
}
type AutoLayout = Preferences["layout"];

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
  recommended?: boolean;
}> = [
  { value: "magnify", titleKey: "layoutMagnify", tagKey: "modeTagMagnify", recommended: true },
  { value: "hybrid", titleKey: "layoutHybrid", tagKey: "modeTagHybrid" },
  { value: "preserve", titleKey: "layoutPreserve", tagKey: "modeTagPreserve" },
  { value: "reflow", titleKey: "layoutReflow", tagKey: "modeTagReflow" },
];

/** Bytes → "12.3 MB", for the engine download counter. */
const fmtMB = (n: number) => `${(n / 1_000_000).toFixed(1)} MB`;

function formatDelta(input: number, output: number) {
  const change = Math.round(((output - input) / input) * 1000) / 10;
  return (change > 0 ? "+" : "") + change.toFixed(1) + "%";
}

/** Bytes → "273 KB" or "2.4 MB", for file & output size badges. */
const fmtFileSize = (n: number) =>
  n >= 1_000_000
    ? fmtMB(n)
    : `${Math.max(1, Math.round(n / 1_000))} KB`;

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

export function PdfToMobile({ messages = zh, locale, convert, engineConfig, showHeader = true, uploadTitle }: PdfToMobileProps) {
  const t = useCallback((k: keyof Messages) => messages[k], [messages]);

  const [files, setFiles] = useState<File[]>([]);
  const original = files[0] ?? null;
  const isBatch = files.length > 1;
  const [htmlSource, setHtmlSource] = useState<File | null>(null);
  const file = htmlSource ?? original;
  const FileTitle = uploadTitle ? "h1" : "span";
  const [dragOverBar, setDragOverBar] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pageProgress, setPageProgress] = useState<{ page: number; total: number } | null>(null);
  const [engine, setEngine] = useState<{ loaded: number; total: number; source: EngineSource } | null>(null);
  const [errorKey, setErrorKey] = useState<ConversionError | null>(null);
  const [result, setResult] = useState<(Output & { url: string }) | null>(null);
  const [batch, setBatch] = useState<BatchEntry<Output, ConversionError>[] | null>(null);
  const [batchIndex, setBatchIndex] = useState(0);
  const [archive, setArchive] = useState<Blob | "error" | null>(null);
  const batchBusy = isBatch && phase === "busy";
  const completed = useMemo(() => batch?.flatMap(item => item.status === "done" ? [item.value] : []) ?? [], [batch]);
  const [canSaveArchiveToDisk, setCanSaveArchiveToDisk] = useState(() => Boolean(getArchivePicker()));
  const [writingArchive, setWritingArchive] = useState(false);
  const archiveWriteRef = useRef<AbortController | null>(null);
  useEffect(() => {
    setArchive(null);
    if (completed.length < 2 || canSaveArchiveToDisk) return;
    const controller = new AbortController();
    void batchArchive(completed, controller.signal).then(
      blob => { if (!controller.signal.aborted) setArchive(blob); },
      () => { if (!controller.signal.aborted) setArchive("error"); },
    );
    return () => controller.abort();
  }, [completed, canSaveArchiveToDisk]);

  const downloadArchive = async () => {
    if (archive instanceof Blob) {
      saveAs(archive, BATCH_ARCHIVE_NAME);
      return;
    }
    const picker = getArchivePicker();
    if (!picker || archiveWriteRef.current) return;
    const controller = new AbortController();
    archiveWriteRef.current = controller;
    setWritingArchive(true);
    setArchive(null);
    try {
      // Must be called during the click, before any import or ZIP work.
      const file = await picker({ suggestedName: BATCH_ARCHIVE_NAME, types: [{ accept: { "application/zip": [".zip"] } }] });
      controller.signal.throwIfAborted();
      await writeBatchArchive(completed, await file.createWritable(), controller.signal);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof DOMException && error.name === "AbortError") return;
      if (error instanceof DOMException && error.name === "SecurityError") setCanSaveArchiveToDisk(false);
      else setArchive("error");
    } finally {
      if (archiveWriteRef.current === controller) {
        archiveWriteRef.current = null;
        setWritingArchive(false);
      }
    }
  };
  const [notice, setNotice] = useState<string | null>(null);

  const [saved] = useState(loadPreferences);
  const [toolTab, setToolTab] = useState<Preferences["toolTab"]>(saved?.toolTab ?? "auto");
  const [html, setHtml] = useState(saved?.html ?? defaultHtml);
  const htmlRangeError = toolTab === "html" && !validHtmlPageRange(html.pageRange ?? "");
  const htmlFormat = html.zip ? "ZIP" : "HTML";
  const isZip = toolTab === "html" && html.zip;
  const [layout, setLayout] = useState<AutoLayout>(saved?.layout ?? "magnify");
  const [device, setDevice] = useState<Preferences["device"]>(saved?.device ?? "phone");
  // Older settings used "auto" for k2pdfopt's default two-column limit.
  const [columns, setColumns] = useState<1 | 2 | 4>(
    saved && saved.columns !== "auto" ? saved.columns : 2,
  );
  const [fontScale, setFontScale] = useState(saved?.fontScale ?? 1);
  const [trimMargins, setTrimMargins] = useState(saved?.trimMargins ?? true);
  const [splitConfig, setSplitConfig] = useState<ColumnSplitConfig>(saved?.splitConfig ?? DEFAULT_SPLIT_CONFIG);

  useEffect(() => {
    savePreferences({ toolTab, html, layout, device, columns, fontScale, trimMargins, splitConfig });
  }, [toolTab, html, layout, device, columns, fontScale, trimMargins, splitConfig]);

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
      abortRef.current = null;
      archiveWriteRef.current?.abort();
      archiveWriteRef.current = null;
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    },
    [],
  );

  const reset = useCallback(() => {
    // A replaced/removed file must also stop the conversion started for the old one.
    const running = abortRef.current;
    abortRef.current = null;
    running?.abort();
    archiveWriteRef.current?.abort();
    archiveWriteRef.current = null;
    setWritingArchive(false);
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    setResult(null);
    setBatch(null);
    setArchive(null);
    setPhase("idle");
    setPageProgress(null);
    setEngine(null);
    setErrorKey(null);
    setNotice(null);
  }, []);

  const handlePickFiles = useCallback(
    (picked: File[]) => {
      if (!picked.length || batchBusy) return false;
      setFiles(picked);
      if (original) {
        setSplitConfig(reusableSplit);
        setHtml(previous => previous.pageRange ? { ...previous, pageRange: "" } : previous);
      }
      setHtmlSource(null);
      setDragOverBar(false);
      reset();
      return false; // prevent auto-upload; we process locally
    },
    [original, reset, batchBusy],
  );

  const handleRemoveFile = useCallback(() => {
    setFiles([]);
    setHtml(previous => previous.pageRange ? { ...previous, pageRange: "" } : previous);
    setSplitConfig(reusableSplit);
    setHtmlSource(null);
    setDragOverBar(false);
    reset();
  }, [reset]);

  const handleRemoveBatchFile = useCallback(
    (index: number) => {
      if (batchBusy) return;
      setFiles((prev) => prev.filter((_, i) => i !== index));
      if (index === 0) setSplitConfig(reusableSplit);
      setHtmlSource(null);
      reset();
    },
    [batchBusy, reset],
  );

  const handleFileBarDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setDragOverBar(false);
      const dropped = Array.from(e.dataTransfer.files);
      if (dropped.length) handlePickFiles(dropped);
    },
    [handlePickFiles],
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
    if (batchBusy) return;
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
    if (abortRef.current || archiveWriteRef.current) return;
    const toHtml = toolTab === "html";
    if (!file) {
      setErrorKey("errNoFile");
      setPhase("error");
      return;
    }
    if ((toolTab === "split" && splitSkipError) || htmlRangeError) return;
    const ac = new AbortController();
    abortRef.current = ac;
    abortNoticeRef.current = null;
    setPhase("busy");
    setPageProgress(null);
    setBatchIndex(0);
    setEngine(null);
    setErrorKey(null);
    setNotice(null);
    setBatch(null);
    setArchive(null);
    const { inactiveParity, ...split } = splitConfig;
    const suffix = toHtml ? (html.zip ? ".zip" : ".html") :
      toolTab === "split" ? "-split.pdf" : device === "tablet" ? "-tablet.pdf" : "-mobile.pdf";
    const used = new Set<string>();
    let readerLanguages: Promise<ReaderLanguages> | undefined;
    const live = () => abortRef.current === ac && !ac.signal.aborted;
    const convertOne = async (source: File, index: number): Promise<Output> => {
      setBatchIndex(index);
      setPageProgress(null);
      setEngine(null);
      // Read files serially and reject bad inputs before initializing any engine.
      if (source.size > 100 * 1024 * 1024) throw new InputError("errTooLarge");
      const head = new Uint8Array(await source.slice(0, 1024).arrayBuffer());
      ac.signal.throwIfAborted();
      if (!hasPdfHeader(head)) throw new InputError("errNotPdf");
      const input = new Uint8Array(await source.arrayBuffer());
      ac.signal.throwIfAborted();
      let pages: number | undefined;
      let noTextLayerFallback = false;
      const opts: ConvertOptions = {
        layout: effectiveLayout, device, columns, fontScale, trimMargins,
        ...(toolTab === "split" ? { split } : {}),
        signal: ac.signal,
        onEngineProgress: ({ loaded, total, source }) => { if (live()) setEngine({ loaded, total, source }); },
        onProgress: ({ page, total }) => {
          if (live() && total > 0 && page > 0) setPageProgress({ page: Math.min(page, total), total });
        },
        onNotice: (code) => {
          if (live() && code === "noTextLayerFallback") {
            noTextLayerFallback = true;
            if (!isBatch) setNotice(t("noticeNoTextLayer"));
          }
        },
      };
      const base = source.name.replace(/\.pdf$/i, "");
      if (toHtml && locale) readerLanguages ??= import("./readerLanguages.js").then(module => module.readerLanguages(locale));
      const languages = readerLanguages ? await readerLanguages : undefined;
      ac.signal.throwIfAborted();
      const blob = toHtml
        ? await (await import("../engine/pdfToHtml.js")).pdfToHtml(
            input, html, base, t("htmlToc"), ac.signal,
            (page, total) => { pages = total; opts.onProgress?.({ page, total }); },
            {
              label: t("htmlDisplay"), original: t("htmlDisplayOriginal"), dark: t("htmlDisplayDark"), grayscale: t("htmlDisplayGray"),
              navigation: { page: t("htmlReaderPage"), go: t("htmlReaderGo"), size: t("htmlReaderSize"),
                fit: t("htmlReaderFit"), actual: t("htmlReaderActual") },
            }, languages,
          )
        : new Blob([await convertFn(input, opts) as BlobPart], { type: "application/pdf" });
      ac.signal.throwIfAborted();
      const name = isBatch ? uniqueBatchName((base || "PDF") + suffix, used) : base + suffix;
      return { name, pages, blob, noTextLayerFallback };
    };

    try {
      if (isBatch) {
        const entries = await runBatch(files, ac.signal, convertOne, classifyError);
        if (abortRef.current !== ac) return;
        setBatch(entries);
        if (ac.signal.aborted) setNotice(abortNoticeRef.current ?? t("cancelled"));
        setPhase("done");
      } else {
        const output = await convertOne(file, 0);
        if (!live()) return;
        if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
        setResult({ ...output, url: URL.createObjectURL(output.blob) });
        setPhase("done");
      }
    } catch (error) {
      if (abortRef.current !== ac) return;
      if (ac.signal.aborted || (error instanceof DOMException && error.name === "AbortError")) {
        setPhase("idle");
        setNotice(abortNoticeRef.current ?? t("cancelled"));
      } else {
        setErrorKey(classifyError(error));
        setPhase("error");
      }
    } finally {
      if (abortRef.current === ac) {
        abortRef.current = null;
        abortNoticeRef.current = null;
      }
    }
  }, [file, files, isBatch, toolTab, html, effectiveLayout, device, columns, fontScale, trimMargins, splitConfig, splitSkipError, htmlRangeError, convertFn, locale, t]);

  const archiveBusy = writingArchive || (!canSaveArchiveToDisk && archive === null);

  const downloadLabel = toolTab === "html"
    ? formatMessage(t("htmlDownload"), { format: htmlFormat })
    : toolTab === "split"
      ? t("splitDownload")
      : device === "tablet"
        ? t("downloadTablet")
        : t("download");

  // Only report progress the selected engine has actually emitted.
  const statusLine = pageProgress
    ? t("converting")
    : !engine
      ? t("preparingConversion")
      : engine.source === "cache"
        ? t("engineReadyFromCache")
        : engine.total > 0 && engine.loaded <= engine.total
          ? formatMessage(t("loadingEngineProgress"), {
              loaded: fmtMB(engine.loaded), total: fmtMB(engine.total),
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
            <div className="rp-upload-hero">
              {uploadTitle && <h1 className="rp-h1">{uploadTitle}</h1>}
              <p className="rp-lede">{t("dragHintSub")}</p>
              <Upload.Dragger
                className="rp-dragger"
                accept="application/pdf,.pdf"
                multiple
                showUploadList={false}
                beforeUpload={(f, picked) => f === picked[0] ? handlePickFiles(picked) : false}
              >
                <div className="rp-drop-inner">
                  <span className="rp-pick-file"><FolderOpenOutlined />{t("choosePdfs")}</span>
                  <span className="rp-drop-hint">{t("dragHint")}</span>
                </div>
              </Upload.Dragger>
              <span className="rp-upload-privacy"><SafetyCertificateOutlined aria-hidden="true" />{t("privacy")}</span>
            </div>
          ) : (
            <div className={`rp-file-group${isBatch ? " is-batch" : ""}`}>
              <div
                className={`rp-file-bar${dragOverBar ? " is-drag-over" : ""}`}
                data-testid="active-file-bar"
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!batchBusy) setDragOverBar(true);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOverBar(false);
                }}
                onDrop={handleFileBarDrop}
              >
                <div className="rp-file-meta">
                  <span className="rp-file-icon" aria-hidden="true">
                    <FilePdfOutlined />
                  </span>
                  <FileTitle
                    className="rp-file-name"
                    dir="ltr"
                    title={isBatch ? files.map((f) => f.name).join("\n") : file.name}
                  >
                    {isBatch ? `${files.length} PDF` : file.name}
                  </FileTitle>
                  <span className="rp-file-size" dir="ltr">
                    {fmtFileSize(isBatch ? files.reduce((bytes, f) => bytes + f.size, 0) : file.size)}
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
                    multiple
                    disabled={batchBusy}
                    showUploadList={false}
                    beforeUpload={(f, picked) => f === picked[0] ? handlePickFiles(picked) : false}
                  >
                    <Button size="small" icon={<SwapOutlined />}>
                      {t(isBatch ? "batchReplace" : "replaceFile")}
                    </Button>
                  </Upload>
                  <Button
                    size="small"
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    disabled={batchBusy}
                    onClick={handleRemoveFile}
                  >
                    {t(isBatch ? "batchRemove" : "removeFile")}
                  </Button>
                </div>
              </div>
              {isBatch && (
                <details className="rp-batch-files">
                  <summary className="rp-batch-summary">
                    <span className="rp-batch-summary-text">{t("batchHint")}</span>
                    <span className="rp-batch-summary-count" dir="ltr">{files.length}</span>
                  </summary>
                  <ol className="rp-batch-queue">
                    {files.map((item, index) => (
                      <li key={index} className="rp-batch-queue-item">
                        <span className="rp-batch-queue-index" dir="ltr" aria-hidden="true">{index + 1}</span>
                        <bdi className="rp-batch-queue-name" title={item.name}>{item.name}</bdi>
                        <span className="rp-batch-queue-size" dir="ltr">{fmtFileSize(item.size)}</span>
                        <Button
                          size="small"
                          type="text"
                          danger
                          className="rp-batch-queue-remove"
                          icon={<CloseOutlined />}
                          disabled={batchBusy}
                          aria-label={`${t("removeFile")} ${item.name}`}
                          onClick={() => handleRemoveBatchFile(index)}
                        />
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </div>
          )}
        </div>

        <ConfigProvider componentDisabled={batchBusy}>
        <Tabs
          className="rp-mode-tabs"
          data-batch-busy={batchBusy || undefined}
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
                  <span className="rp-tab-title"><MobileOutlined />{t("tabAuto")}</span>
                  <span className="rp-tab-sub">{t("tabAutoSub")}</span>
                </span>
              ),
              children: (
                <div className="rp-tab-body">
                  <div className="rp-layout-section">
                    <div className="rp-layout-head">
                      <Typography.Text strong className="rp-section-label">{t("layout")}</Typography.Text>
                      <div className="rp-device">
                        <span>{t("device")}</span>
                        <Segmented
                          aria-label={t("device")}
                          value={device}
                          onChange={(v) => changeSetting(() => setDevice(v as "phone" | "tablet"))}
                          options={[
                            { icon: <MobileOutlined />, label: t("devicePhone"), value: "phone" },
                            { icon: <TabletOutlined />, label: t("deviceTablet"), value: "tablet" },
                          ]}
                        />
                      </div>
                    </div>
                    <Segmented
                      block
                      className="rp-mode-cards"
                      aria-label={t("layout")}
                      value={layout}
                      onChange={(v) => changeSetting(() => setLayout(v as AutoLayout))}
                      options={LAYOUT_OPTIONS.map((opt) => ({
                        value: opt.value,
                        label: (
                          <div className="rp-mode-card">
                            <ModeDiagram kind={opt.value} />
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
                    <Typography.Paragraph className="rp-desc" type="secondary" aria-live="polite">
                      <InfoCircleOutlined aria-hidden="true" />
                      <span>{t(LAYOUT_DESC[layout])}</span>
                    </Typography.Paragraph>
                  </div>
                  {layout === "reflow" && (
                    <div className="rp-reflow-knobs">
                      <div className="rp-setting">
                        <span>{t("columns")}</span>
                        <Segmented
                          block
                          className="rp-columns"
                          aria-label={t("columns")}
                          value={columns}
                          onChange={(v) => changeSetting(() => setColumns(v))}
                          options={[1, 2, 4] as const}
                        />
                      </div>
                      <div className="rp-setting">
                        <span>{formatMessage(t("fontScaleValue"), { scale: fontScale.toFixed(1) })}</span>
                        <Slider
                          aria-label={t("fontScale")}
                          min={0.6}
                          max={2}
                          step={0.1}
                          value={fontScale}
                          onChange={(v) => changeSetting(() => setFontScale(v))}
                        />
                      </div>
                      <label className="rp-switch">
                        <Switch
                          aria-label={t("trimMargins")}
                          checked={trimMargins}
                          onChange={(v) => changeSetting(() => setTrimMargins(v))}
                        />
                        {t("trimMargins")}
                      </label>
                    </div>
                  )}
                  {file && <Typography.Text className="rp-note">{t("autoEngineNote")}</Typography.Text>}
                </div>
              ),
            },
            {
              key: "split",
              label: (
                <span className="rp-tab-item">
                  <span className="rp-tab-title"><ScissorOutlined />{t("layoutSplit")}</span>
                  <span className="rp-tab-sub">{t("tabSplitSub")}</span>
                </span>
              ),
              children: (
                <div className="rp-tab-body">
                  <Typography.Paragraph className="rp-desc" type="secondary">
                    {t("descSplit")}
                  </Typography.Paragraph>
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
                  <span className="rp-tab-title"><FileTextOutlined />{t("tabHtml")}</span>
                  <span className="rp-tab-sub">AVIF · WebP · JPEG</span>
                </span>
              ),
              children: <HtmlSettings value={html} messages={messages} disabled={batchBusy}
                rangeError={phase === "error" && errorKey === "htmlRangeError"}
                onChange={(next) => changeSetting(() => setHtml(next))} />,
            },
          ]}
        />
        </ConfigProvider>

        <div className="rp-run-slot" hidden={!file}>
          <div data-testid="convert-btn" className="rp-cta-wrap" hidden={!file || phase === "busy"}>
            <Button
              type={phase === "done" ? "default" : "primary"}
              size="large"
              block
              icon={toolTab === "html" ? (html.zip ? <FileZipOutlined /> : <FileTextOutlined />)
                : toolTab === "split" ? <ScissorOutlined /> : device === "tablet" ? <TabletOutlined /> : <MobileOutlined />}
              onClick={() => onConvert()}
              disabled={!file || splitSkipError || htmlRangeError || writingArchive}
            >
              {isBatch ? t("batchStart")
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
                <span className="rp-busy-spinner" aria-hidden="true">
                  <LoadingOutlined spin />
                </span>
                <div className="rp-busy-status" data-testid="status-line" role="status">
                  {isBatch && (
                    <div className="rp-busy-file">
                      <bdi className="rp-busy-step">{batchIndex + 1}/{files.length}</bdi>
                      <bdi className="rp-busy-filename">{files[batchIndex]?.name}</bdi>
                    </div>
                  )}
                  <div className={isBatch ? "rp-busy-detail" : undefined}>
                    {statusLine}
                    {pageProgress && <> · {t("htmlPages")} <bdi>{pageProgress.page}/{pageProgress.total}</bdi></>}
                  </div>
                </div>
                <div data-testid="cancel-btn">
                  <Button size="small" onClick={onCancel}>{t("cancel")}</Button>
                </div>
              </div>
              {pageProgress && (
                <progress className="rp-page-progress" aria-label={t("htmlPages")}
                  value={pageProgress.page} max={pageProgress.total} />
              )}
            </div>
          )}
        </div>

        {phase === "error" && errorKey && (
          <Alert type="error" showIcon title={t(errorKey)} />
        )}

        {notice && phase !== "busy" && <Alert type="info" showIcon title={notice} />}

        {phase === "done" && batch && (
          <section className="rp-result-card rp-batch-results" aria-label={t("resultTitle")}>
            <div className="rp-result-head">
              <div className="rp-result-info" role="status">
                {completed.length === batch.length ? (
                  <CheckCircleFilled className="rp-result-check" aria-hidden="true" />
                ) : completed.length === 0 ? (
                  <CloseCircleFilled className="rp-result-error" aria-hidden="true" />
                ) : (
                  <ExclamationCircleFilled className="rp-result-warn" aria-hidden="true" />
                )}
                <div className="rp-batch-head-text">
                  <span className="rp-result-title">{t("resultTitle")}</span>
                  <bdi className={`rp-batch-count ${completed.length === batch.length ? "is-ok" : completed.length === 0 ? "is-err" : "is-partial"}`}>
                    {completed.length}/{batch.length}
                  </bdi>
                </div>
              </div>
              {completed.length > 1 && archive !== "error" && (
                <Button
                  type="primary"
                  loading={archiveBusy}
                  disabled={archiveBusy}
                  icon={<FileZipOutlined />}
                  onClick={() => void downloadArchive()}
                >
                  {formatMessage(t("htmlDownload"), { format: "ZIP" })}
                </Button>
              )}
            </div>
            {completed.length > 1 && (archive === "error" || archiveBusy) && (
              <p className={`rp-batch-archive-note${archive === "error" ? " is-error" : ""}`} role="status">
                {archive === "error" && <ExclamationCircleFilled aria-hidden="true" />}
                <span>{archive === "error" ? t("batchArchiveError") : t("batchPreparing")}</span>
              </p>
            )}
            <ul className="rp-batch-list" role="list">
              {batch.map((item, index) => (
                <li key={index} className="rp-batch-row" data-status={item.status}>
                  <span className="rp-batch-row-icon" aria-hidden="true">
                    {item.status === "done" ? (
                      <CheckCircleFilled />
                    ) : item.status === "error" ? (
                      <CloseCircleFilled />
                    ) : (
                      <MinusCircleOutlined />
                    )}
                  </span>
                  <div className="rp-batch-row-main">
                    <div className="rp-batch-row-title">
                      <bdi className="rp-batch-row-name" title={item.file.name}>{item.file.name}</bdi>
                      {item.status === "done" && (
                        <span className="rp-batch-row-meta" dir="ltr">
                          {fmtFileSize(item.value.blob.size)}
                          {toolTab === "html" && item.file.size > 0 && ` (${formatDelta(item.file.size, item.value.blob.size)})`}
                          {item.value.pages ? ` · ${t("htmlPages")} ${item.value.pages}` : ""}
                        </span>
                      )}
                    </div>
                    {item.status === "done" && item.value.noTextLayerFallback && (
                      <span className="rp-batch-row-fallback">
                        <InfoCircleOutlined aria-hidden="true" />
                        <span>{t("noticeNoTextLayer")}</span>
                      </span>
                    )}
                    {item.status !== "done" && (
                      <span className={`rp-batch-row-msg is-${item.status}`}>
                        {item.status === "skipped" ? t("batchSkipped") : t(item.error)}
                      </span>
                    )}
                  </div>
                  {item.status === "done" && (
                    <Button
                      size="small"
                      className="rp-batch-row-dl"
                      icon={<DownloadOutlined />}
                      title={item.value.name}
                      aria-label={`${downloadLabel} — ${item.value.name}`}
                      onClick={() => saveAs(item.value.blob, item.value.name)}
                    >
                      {downloadLabel}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {phase === "done" && result && (
          <div className="rp-result-card">
            <div className="rp-result-head">
              <div className="rp-result-info" role="status">
                <CheckCircleFilled className="rp-result-check" />
                <div>
                  <div className="rp-result-title">{t("resultTitle")}</div>
                  <div className="rp-result-sub" dir="ltr">
                    {result.name}{toolTab !== "html" && ` · ${fmtFileSize(result.blob.size)}`}
                  </div>
                  {toolTab === "html" && file && (
                    <div className="rp-result-sub">
                      <bdi dir="ltr">PDF {fmtFileSize(file.size)} → {htmlFormat} {fmtFileSize(result.blob.size)}
                        {file.size > 0 && ` (${formatDelta(file.size, result.blob.size)})`}
                      </bdi>
                      {result.pages && ` · ${t("htmlPages")} ${result.pages}`}
                    </div>
                  )}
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
                      setHtml(previous => previous.pageRange ? { ...previous, pageRange: "" } : previous);
                      setToolTab("html");
                    }}
                  >
                    {t("htmlSettings")}
                  </Button>
                )}
                <div data-testid="download-btn">
                  <Button
                    type="primary"
                    icon={<DownloadOutlined />}
                    onClick={() => saveAs(result.url, result.name)}
                  >
                    {downloadLabel} ({fmtFileSize(result.blob.size)})
                  </Button>
                </div>
              </div>
            </div>
            {!isZip && <iframe
              title={toolTab === "html" ? t("tabHtml") : t("previewTitle")}
              // Firefox blocks blob: fragment links from opaque origins. Keep scripts disabled.
              sandbox={toolTab === "html" ? "allow-same-origin" : undefined}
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
