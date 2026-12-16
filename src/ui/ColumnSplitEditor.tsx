import { useCallback, useContext, useId, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Alert, Button, Collapse, ConfigProvider, Input, InputNumber, Space, Typography } from "antd";
import { AimOutlined, LeftOutlined, ReloadOutlined, RightOutlined } from "@ant-design/icons";
import {
  buildTileOrder,
  detectColumnCuts,
  evenCuts,
  parsePageRanges,
  splitTiles,
  splitResolver,
  type SplitLayout,
} from "../engine/columnSplit.js";
import type { TextItem } from "../engine/segment.js";
import { ReadingOrder, customOrder, resizeOrder, tileName } from "./ReadingOrder.js";
import { SplitLayouts, type LayoutRule } from "./SplitLayouts.js";
import { formatMessage, type Messages } from "./messages.js";

export interface ColumnSplitConfig extends Required<SplitLayout> {
  skipPages: string;
  rules: LayoutRule[];
  inactiveParity?: LayoutRule[];
}

export const DEFAULT_SPLIT_CONFIG: ColumnSplitConfig = {
  columns: 3,
  rows: 1,
  colCuts: evenCuts(3),
  rowCuts: evenCuts(1),
  overlapPt: 0,
  skipPages: "",
  rules: [],
  rtl: false,
  oddLastColFirst: false,
  columnOrder: [],
  tileOrder: [],
};

export interface ColumnSplitEditorProps {
  file: File | null;
  value: ColumnSplitConfig;
  converting?: boolean;
  onChange: (next: ColumnSplitConfig) => void;
  messages: Messages;
}

const MIN_LINE_GAP = 0.02;

// Keep each drag handle clear of perpendicular cuts.
function gripPosition(cuts: number[]) {
  let widest = 0;
  let middle = 0.5;
  for (let i = 1; i < cuts.length; i++) {
    const gap = cuts[i] - cuts[i - 1];
    if (gap > widest + 1e-6) {
      widest = gap;
      middle = cuts[i - 1] + gap / 2;
    }
  }
  return middle * 100 + "%";
}

const SPLIT_PRESETS: Array<{
  key: keyof Messages;
  columns: number;
  rows: number;
}> = [
  { key: "splitPreset2", columns: 2, rows: 1 },
  { key: "splitPreset3", columns: 3, rows: 1 },
  { key: "splitPreset4", columns: 4, rows: 1 },
  { key: "splitPreset2x2", columns: 2, rows: 2 },
];

// Compute tile reading-order badges for both the active preview page and the live schematic.
function tileBadges(value: Required<SplitLayout>, pageNo: number) {
  const nCols = Math.max(1, value.colCuts.length - 1);
  const nRows = Math.max(1, value.rowCuts.length - 1);
  return buildTileOrder(nCols, nRows, value, pageNo).map((id, index) => {
    const c = id % nCols;
    const r = Math.floor(id / nCols);
    return {
      id,
      order: index + 1,
      width: (value.colCuts[c + 1] - value.colCuts[c]) * 100,
      height: (value.rowCuts[r + 1] - value.rowCuts[r]) * 100,
      leftPct: value.colCuts[c] * 100,
      topPct: value.rowCuts[r] * 100,
    };
  });
}

function SplitDiagram({ layout, page }: { layout: Required<SplitLayout>; page: number }) {
  return (
    <div className="rp-split-schematic-sheet" dir="ltr" aria-hidden="true">
      {tileBadges(layout, page).map(({ id, order, leftPct, topPct, width, height }) => (
        <span
          key={order}
          className="rp-schematic-tile"
          style={{ left: leftPct + "%", top: topPct + "%", width: width + "%", height: height + "%" }}
        >
          <b>{customOrder(layout).length ? tileName(id, layout) : order}</b>
        </span>
      ))}
      {layout.colCuts.slice(1, -1).map((c, i) => (
        <span key={i} className="rp-schematic-line-v" style={{ left: c * 100 + "%" }} />
      ))}
      {layout.rowCuts.slice(1, -1).map((c, i) => (
        <span key={i} className="rp-schematic-line-h" style={{ top: c * 100 + "%" }} />
      ))}
    </div>
  );
}

function OrderSummary({ layout }: { layout: Required<SplitLayout> }) {
  const order = customOrder(layout);
  if (!order.length || order.length > 16) return null;
  return <strong className="rp-order-summary" dir="ltr">{order.map(id => tileName(id, layout)).join(" → ")}</strong>;
}

function GridControls({ value, messages, onChange }: {
  value: Required<SplitLayout>;
  messages: Messages;
  onChange: (layout: Required<SplitLayout>) => void;
}) {
  return (
    <div className="rp-split-bar">
      <div className="rp-split-presets">
        <Typography.Text className="rp-split-label">{messages.splitPresets}</Typography.Text>
        <div className="rp-split-preset-btns">
          {SPLIT_PRESETS.map((p) => {
            const active = value.columns === p.columns && value.rows === p.rows;
            return (
              <Button
                key={p.key}
                size="small"
                aria-pressed={active}
                icon={
                  <span
                    className="rp-grid-icon"
                    aria-hidden="true"
                    style={{ gridTemplateColumns: "repeat(" + p.columns + ", 1fr)" }}
                  >
                    {Array.from({ length: p.columns * p.rows }, (_, i) => (
                      <i key={i} />
                    ))}
                  </span>
                }
                type={active ? "primary" : "default"}
                onClick={() =>
                  onChange({
                    ...value,
                    columns: p.columns,
                    rows: p.rows,
                    colCuts: evenCuts(p.columns),
                    rowCuts: evenCuts(p.rows),
                  })
                }
              >
                {messages[p.key]}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="rp-split-controls">
        <label className="rp-split-field">
          <Typography.Text>{messages.splitColumns}</Typography.Text>
          <InputNumber
            aria-label={messages.splitColumns}
            min={1}
            max={12}
            value={value.columns}
            onChange={(v) => {
              const n = Math.min(12, Math.max(1, Math.round(Number(v) || 1)));
              onChange({ ...value, columns: n, colCuts: evenCuts(n) });
            }}
          />
        </label>
        <label className="rp-split-field">
          <Typography.Text>{messages.splitRows}</Typography.Text>
          <InputNumber
            aria-label={messages.splitRows}
            min={1}
            max={12}
            value={value.rows}
            onChange={(v) => {
              const n = Math.min(12, Math.max(1, Math.round(Number(v) || 1)));
              onChange({ ...value, rows: n, rowCuts: evenCuts(n) });
            }}
          />
        </label>
      </div>
    </div>
  );
}

interface PdfViewportLike {
  width: number;
  height: number;
  transform: number[];
}

interface PdfPageLike {
  getViewport(opts: { scale: number; offsetX?: number; offsetY?: number }): PdfViewportLike;
  render(opts: {
    canvas: HTMLCanvasElement;
    canvasContext: CanvasRenderingContext2D;
    viewport: PdfViewportLike;
  }): { promise: Promise<void> };
  getTextContent(): Promise<{
    items: Array<{ str?: string; transform?: number[]; width?: number; height?: number }>;
  }>;
  cleanup?: () => void;
}

interface PdfDocLike {
  numPages: number;
  getPage(pageNumber: number): Promise<PdfPageLike>;
}

export function ColumnSplitEditor({
  file,
  value: config,
  onChange: commit,
  messages,
  converting = false,
}: ColumnSplitEditorProps) {
  const { direction } = useContext(ConfigProvider.ConfigContext);
  const [pageNo, setPageNo] = useState(1);
  const [tile, setTile] = useState<number | null>(null);
  const preview = tile !== null;
  const { rules, inactiveParity, skipPages, ...base } = config;
  const resolve = useMemo(() => splitResolver(rules), [rules]);
  const active = resolve(pageNo);
  const sides = rules.filter(rule => rule.scope !== "range");
  const showParityEditors = active?.scope !== "range" && sides.length === 2;
  const value = active?.layout ?? config;
  const onChange = useCallback(
    (next: Required<SplitLayout>) => {
      next = resizeOrder(active?.layout ?? config, next);
      if (!active) commit({ ...config, ...next });
      else commit({ ...config, rules: rules.map((r) => (r === active ? { ...r, layout: next } : r)) });
    },
    [active, commit, config, rules],
  );
  const hintId = useId();
  const isRtl = direction === "rtl";
  const [numPages, setNumPages] = useState(0);
  const [previewReady, setPreviewReady] = useState(false);
  const [detectNotice, setDetectNotice] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const docRef = useRef<PdfDocLike | null>(null);
  const utilRef = useRef<{ transform(m1: number[], m2: number[]): number[] } | null>(null);
  const renderQueueRef = useRef<Promise<void>>(Promise.resolve());
  const valueRef = useRef(value);
  valueRef.current = value;

  const detectionId = useRef(0);
  useLayoutEffect(() => {
    setDetectNotice(null);
    return () => {
      // Starting an export freezes its cuts, even if extraction finishes after download is ready.
      detectionId.current++;
    };
  }, [file, pageNo, config, converting, preview]);

  const { skippedSet, skipError } = useMemo(() => {
    try {
      return { skippedSet: parsePageRanges(skipPages), skipError: false };
    } catch {
      return { skippedSet: new Set<number>(), skipError: true };
    }
  }, [skipPages]);

  const pageIsSkipped = previewReady && skippedSet.has(pageNo);
  const offsets = useMemo(() => {
    const starts = [0];
    for (let p = 1; p <= numPages; p++) {
      const layout = resolve(p)?.layout ?? config;
      starts.push(starts[p - 1] + (skippedSet.has(p) ? 1 : layout.columns * layout.rows));
    }
    return starts;
  }, [numPages, resolve, skippedSet, config.columns, config.rows]);
  const current = preview ? offsets[pageNo - 1] + tile + 1 : pageNo;
  const total = preview ? offsets[numPages] : numPages;
  function navigate(delta: number) {
    if (preview) {
      const target = current + delta;
      const source = offsets.findIndex((end) => end >= target);
      setPageNo(source);
      setTile(target - offsets[source - 1] - 1);
    } else setPageNo(pageNo + delta);
  }
  const previewLayout = preview && !pageIsSkipped ? value : null;

  // Load PDF document lazily via pdf.js whenever the file changes.
  useEffect(() => {
    let cancelled = false;
    let loadingTask: { promise: Promise<PdfDocLike>; destroy: () => Promise<void> } | null = null;
    docRef.current = null;
    setTile(null);
    setNumPages(0);
    setPageNo(1);
    setPreviewReady(false);
    setDetectNotice(null);

    if (!file) return;

    (async () => {
      try {
        const buf = await file.arrayBuffer();
        if (cancelled) return;
        const [pdfjs, pdfjsWorker] = await Promise.all([
          import("pdfjs-dist/legacy/build/pdf.mjs"),
          import("pdfjs-dist/legacy/build/pdf.worker.mjs"),
        ]);
        if (cancelled) return;
        (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = pdfjsWorker;
        utilRef.current = pdfjs.Util;
        // Private Uint8Array copy so pdf.js transfer never detaches caller memory.
        const task = pdfjs.getDocument({ data: new Uint8Array(buf) });
        loadingTask = task as unknown as typeof loadingTask;
        const doc = (await task.promise) as unknown as PdfDocLike;
        if (cancelled) {
          await task.destroy();
          return;
        }
        docRef.current = doc;
        setNumPages(doc.numPages);
        setPageNo(1);
        setPreviewReady(true);
      } catch {
        // Gracefully hide preview in environments without canvas/valid PDF bytes (e.g. jsdom).
        if (!cancelled) {
          docRef.current = null;
          setNumPages(0);
          setPreviewReady(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      docRef.current = null;
      void loadingTask?.destroy();
    };
  }, [file]);

  // Render the active preview page sequentially so rapid Prev/Next clicks don't race.
  useEffect(() => {
    const doc = docRef.current;
    const canvas = canvasRef.current;
    if (!previewReady || !doc || !canvas) return;
    let cancelled = false;

    renderQueueRef.current = renderQueueRef.current
      .then(async () => {
        if (cancelled) return;
        const page = await doc.getPage(pageNo);
        if (cancelled) return;
        const v1 = page.getViewport({ scale: 1 });
        const [left, right, top, bottom] =
          previewLayout && tile !== null
            ? splitTiles(previewLayout, pageNo, v1.width, v1.height)[tile].bounds
            : [0, 1, 0, 1];
        const width = v1.width * (right - left);
        const height = v1.height * (bottom - top);
        const scale = 1400 / Math.max(1, width, height);
        const vp = page.getViewport({
          scale,
          offsetX: -left * v1.width * scale,
          offsetY: -top * v1.height * scale,
        });
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setTile(null);
          setPreviewReady(false);
          return;
        }
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
        page.cleanup?.();
      })
      .catch(() => {
        if (!cancelled) {
          setTile(null);
          setPreviewReady(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [previewReady, pageNo, numPages, tile, previewLayout]);

  const updateCut = useCallback(
    (axis: "col" | "row", index: number, nextFrac: number) => {
      const cur = valueRef.current;
      const cuts = axis === "col" ? [...cur.colCuts] : [...cur.rowCuts];
      const minAllowed = index > 0 ? cuts[index - 1] + MIN_LINE_GAP : 0;
      const maxAllowed = index < cuts.length - 1 ? cuts[index + 1] - MIN_LINE_GAP : 1;
      cuts[index] = Math.max(minAllowed, Math.min(maxAllowed, nextFrac));
      onChange(axis === "col" ? { ...cur, colCuts: cuts } : { ...cur, rowCuts: cuts });
    },
    [onChange],
  );

  const handleAutoDetect = useCallback(async () => {
    const doc = docRef.current;
    const util = utilRef.current;
    if (!doc || !util) return;
    const id = ++detectionId.current;
    setDetectNotice(null);
    try {
      const page = await doc.getPage(pageNo);
      if (id !== detectionId.current) return;
      const vp = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      page.cleanup?.();
      if (id !== detectionId.current) return;
      const items: TextItem[] = [];
      for (const it of content.items) {
        if (!it.str?.trim() || !it.transform || typeof it.width !== "number" || typeof it.height !== "number") {
          continue;
        }
        const tx = util.transform(vp.transform, it.transform);
        // The text dimensions are in PDF user space. Normalize the original
        // text axes, keeping the viewport's UserUnit, rotation and Y flip.
        const [a, b, c, d] = it.transform;
        const axisX = Math.hypot(a, b);
        const axisY = Math.hypot(c, d);
        if (!axisX || !axisY) continue;
        const w = it.width / axisX;
        const h = it.height / axisY;
        const wx = tx[0] * w;
        const wy = tx[1] * w;
        const hx = tx[2] * h;
        const hy = tx[3] * h;
        items.push({
          x0: tx[4] + Math.min(0, wx) + Math.min(0, hx),
          y0: tx[5] + Math.min(0, wy) + Math.min(0, hy),
          x1: tx[4] + Math.max(0, wx) + Math.max(0, hx),
          y1: tx[5] + Math.max(0, wy) + Math.max(0, hy),
          str: it.str,
        });
      }

      const cur = valueRef.current;
      const detected =
        detectColumnCuts(items, vp.width, vp.height, cur.columns >= 2 ? cur.columns : undefined) ??
        detectColumnCuts(items, vp.width, vp.height);

      if (!detected) {
        setDetectNotice(messages.splitAutoDetectNone);
        return;
      }
      onChange({
        ...cur,
        columns: detected.detectedCols,
        colCuts: detected.colCuts,
        rowCuts: cur.rows === 1 ? detected.rowCuts : cur.rowCuts,
      });
    } catch {
      if (id === detectionId.current) setDetectNotice(messages.splitAutoDetectNone);
    }
  }, [pageNo, onChange, messages.splitAutoDetectNone]);

  function updateSide(rule: LayoutRule, next: Required<SplitLayout>) {
    const layout = resizeOrder(rule.layout, next);
    commit({ ...config, rules: rules.map(r => r === rule ? { ...r, layout } : r) });
    // Follow the edited side without jumping back to its first page on every change.
    if (!previewReady || active === rule) return;
    for (let n = rule.scope === "odd" ? 1 : 2; n <= numPages; n += 2) {
      if (resolve(n) === rule && !skippedSet.has(n)) {
        setPageNo(n);
        break;
      }
    }
  }

  const leftTrim = value.colCuts[0] ?? 0;
  const rightTrim = 1 - (value.colCuts[value.colCuts.length - 1] ?? 1);
  const topTrim = value.rowCuts[0] ?? 0;
  const bottomTrim = 1 - (value.rowCuts[value.rowCuts.length - 1] ?? 1);

  return (
    <div className="rp-split-editor" data-testid="split-editor">
      <div className="rp-split-stack" data-schematic={!previewReady}>
        {!preview && (
          <SplitLayouts
            key={previewReady ? "document" : "setup"}
            resolve={resolve}
            rules={rules}
            active={active}
            layout={base}
            total={numPages}
            messages={messages}
            go={setPageNo}
            onToggle={(enabled) => {
              const ranges = rules.filter(rule => rule.scope === "range");
              const parity = inactiveParity ?? [
                { scope: "odd" as const, layout: base },
                { scope: "even" as const, layout: base },
              ];
              commit({
                ...config,
                rules: enabled ? [...parity, ...ranges] : ranges,
                inactiveParity: enabled ? undefined : rules.filter(rule => rule.scope !== "range"),
              });
              if (!previewReady) setPageNo(1);
            }}
            onChange={(next) => commit({ ...config, rules: next })}
          />
        )}
        {!preview && (showParityEditors ? (
          <div className="rp-parity-grid">
            {sides.map(rule => {
              const odd = rule.scope === "odd";
              const name = odd ? messages.splitOdd : messages.splitEven;
              const side = rule.layout;
              const update = (next: Required<SplitLayout>) => updateSide(rule, next);
              return (
                <section key={rule.scope} aria-label={name} className="rp-parity-side">
                  <div className="rp-side-heading">
                    <h4>{name}</h4>
                    <span dir="ltr">{odd ? "1, 3, 5…" : "2, 4, 6…"}</span>
                  </div>
                  <GridControls value={side} messages={messages} onChange={update} />
                  <ReadingOrder
                    key={side.columns + "-" + side.rows}
                    value={side}
                    groupLabel={name}
                    sharedHintId={hintId}
                    messages={messages}
                    onChange={update}
                  />
                  {!previewReady && (
                    <div className="rp-split-schematic-wrap">
                      <SplitDiagram layout={side} page={odd ? 1 : 2} />
                      <OrderSummary layout={side} />
                    </div>
                  )}
                </section>
              );
            })}
            {sides.some(rule => customOrder(rule.layout).length) && (
              <span className="rp-order-hint" id={hintId}>
                {sides.some(rule => rule.layout.rows > 1 && customOrder(rule.layout).length)
                  ? messages.splitTileHint : messages.splitMoveHint}
              </span>
            )}
          </div>
        ) : (
          <GridControls value={value} messages={messages} onChange={onChange} />
        ))}

        {!preview && !showParityEditors && value.columns * value.rows > 1 && (
          <ReadingOrder
            key={pageNo + "-" + value.columns + "-" + value.rows}
            value={value}
            messages={messages}
            onChange={onChange}
          />
        )}

        {previewReady && numPages > 0 ? (
          <div className="rp-split-stage-wrap">
            <div className="rp-split-toolbar">
              <Space size="small" wrap className="rp-page-nav">
                <Button
                  size="small"
                  aria-label={messages.splitPrev}
                  icon={isRtl ? <RightOutlined /> : <LeftOutlined />}
                  disabled={current <= 1}
                  onClick={() => navigate(-1)}
                >
                  {messages.splitPrev}
                </Button>
                <Typography.Text className="rp-split-pagenum" dir="ltr">
                  {current} / {total}
                </Typography.Text>
                <Button
                  size="small"
                  icon={isRtl ? <LeftOutlined /> : <RightOutlined />}
                  iconPlacement="end"
                  aria-label={messages.splitNext}
                  disabled={current >= total}
                  onClick={() => navigate(1)}
                >
                  {messages.splitNext}
                </Button>
              </Space>
              {!preview && !pageIsSkipped && (
                <Space size="small" wrap className="rp-split-actions">
                  <Button size="small" icon={<AimOutlined />} disabled={converting} onClick={handleAutoDetect}>
                    {messages.splitAutoDetect}
                  </Button>
                  <Button
                    size="small"
                    icon={<ReloadOutlined />}
                    onClick={() =>
                      onChange({
                        ...value,
                        colCuts: evenCuts(value.columns),
                        rowCuts: evenCuts(value.rows),
                      })
                    }
                  >
                    {messages.splitResetLines}
                  </Button>
                </Space>
              )}
              <Space size="small" wrap>
                {preview && (
                  <Typography.Text type="secondary">
                    {messages.splitSource} {pageNo}
                  </Typography.Text>
                )}
                <Button
                  className="rp-preview-toggle"
                  disabled={skipError && !preview}
                  color="primary"
                  variant="outlined"
                  onClick={() => setTile(preview ? null : 0)}
                >
                  {preview ? messages.splitEdit : messages.splitPreview}
                </Button>
              </Space>
            </div>

            {!preview && !pageIsSkipped && (
              <Typography.Text type="secondary" className="rp-split-drag-hint">
                {messages.splitDragHint}
              </Typography.Text>
            )}

            {!preview && detectNotice && <Alert type="info" showIcon title={detectNotice} />}

            <div className="rp-split-stage-frame">
              <div className="rp-split-stage" data-result={preview} dir="ltr" data-testid="split-stage">
                <canvas ref={canvasRef} />

                {!preview && !pageIsSkipped && (
                  <>
                    {/* Trimmed outer margin masks give immediate visual feedback when dragging edge lines inward. */}
                    {leftTrim > 0.001 && (
                      <div className="rp-crop-mask rp-crop-left" style={{ width: `${leftTrim * 100}%` }} />
                    )}
                    {rightTrim > 0.001 && (
                      <div className="rp-crop-mask rp-crop-right" style={{ width: `${rightTrim * 100}%` }} />
                    )}
                    {topTrim > 0.001 && (
                      <div
                        className="rp-crop-mask rp-crop-top"
                        style={{
                          left: `${leftTrim * 100}%`,
                          right: `${rightTrim * 100}%`,
                          height: `${topTrim * 100}%`,
                        }}
                      />
                    )}
                    {bottomTrim > 0.001 && (
                      <div
                        className="rp-crop-mask rp-crop-bottom"
                        style={{
                          left: `${leftTrim * 100}%`,
                          right: `${rightTrim * 100}%`,
                          height: `${bottomTrim * 100}%`,
                        }}
                      />
                    )}

                    {!pageIsSkipped && tileBadges(value, pageNo).map((b) => (
                      <span
                        key={`badge-${b.order}`}
                        className="rp-tile-badge"
                        style={{ left: `${b.leftPct}%`, top: `${b.topPct}%` }}
                      >
                        {customOrder(value).length ? tileName(b.id, value) + " · " : ""}{b.order}
                      </span>
                    ))}
                    {value.colCuts.map((c, idx) => (
                      <div
                        key={`v-${idx}`}
                        role="slider"
                        tabIndex={0}
                        aria-label={formatMessage(messages.splitColCutAria, { index: idx + 1 })}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(c * 100)}
                        className="rp-cut rp-cut-v"
                        style={{ left: `${c * 100}%` }}
                        onPointerDown={(e) => {
                          const el = e.currentTarget;
                          el.setPointerCapture?.(e.pointerId);
                          const onMove = (ev: PointerEvent) => {
                            const rect = canvasRef.current?.getBoundingClientRect();
                            if (!rect || rect.width <= 0) return;
                            updateCut("col", idx, (ev.clientX - rect.left) / rect.width);
                          };
                          const onUp = () => {
                            el.removeEventListener("pointermove", onMove);
                            el.removeEventListener("pointerup", onUp);
                            el.removeEventListener("pointercancel", onUp);
                          };
                          el.addEventListener("pointermove", onMove);
                          el.addEventListener("pointerup", onUp);
                          el.addEventListener("pointercancel", onUp);
                        }}
                        onKeyDown={(e) => {
                          const step = e.shiftKey ? 0.05 : 0.01;
                          if (e.key === "ArrowLeft") {
                            e.preventDefault();
                            updateCut("col", idx, c - step);
                          } else if (e.key === "ArrowRight") {
                            e.preventDefault();
                            updateCut("col", idx, c + step);
                          }
                        }}
                      >
                        <span
                          className="rp-cut-grip"
                          style={{ top: gripPosition(value.rowCuts) }}
                          aria-hidden="true"
                        />
                      </div>
                    ))}
                    {value.rowCuts.map((c, idx) => (
                      <div
                        key={`h-${idx}`}
                        role="slider"
                        tabIndex={0}
                        aria-label={formatMessage(messages.splitRowCutAria, { index: idx + 1 })}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(c * 100)}
                        className="rp-cut rp-cut-h"
                        style={{ top: `${c * 100}%` }}
                        onPointerDown={(e) => {
                          const el = e.currentTarget;
                          el.setPointerCapture?.(e.pointerId);
                          const onMove = (ev: PointerEvent) => {
                            const rect = canvasRef.current?.getBoundingClientRect();
                            if (!rect || rect.height <= 0) return;
                            updateCut("row", idx, (ev.clientY - rect.top) / rect.height);
                          };
                          const onUp = () => {
                            el.removeEventListener("pointermove", onMove);
                            el.removeEventListener("pointerup", onUp);
                            el.removeEventListener("pointercancel", onUp);
                          };
                          el.addEventListener("pointermove", onMove);
                          el.addEventListener("pointerup", onUp);
                          el.addEventListener("pointercancel", onUp);
                        }}
                        onKeyDown={(e) => {
                          const step = e.shiftKey ? 0.05 : 0.01;
                          if (e.key === "ArrowUp") {
                            e.preventDefault();
                            updateCut("row", idx, c - step);
                          } else if (e.key === "ArrowDown") {
                            e.preventDefault();
                            updateCut("row", idx, c + step);
                          }
                        }}
                      >
                        <span
                          className="rp-cut-grip"
                          style={{ left: gripPosition(value.colCuts) }}
                          aria-hidden="true"
                        />
                      </div>
                    ))}
                  </>
                )}
                {!preview && pageIsSkipped && (
                  <div className="rp-split-skipped-overlay">
                    <span>{messages.splitSkippedBanner}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : !showParityEditors ? (
          <div className="rp-split-schematic-wrap">
            <SplitDiagram layout={value} page={pageNo} />
            <OrderSummary layout={value} />
            <Typography.Text type="secondary" className="rp-split-empty-hint">
              {file ? messages.splitPreviewUnavailable : !customOrder(value).length ? messages.splitEmptyHint
                : value.rows > 1 ? messages.splitTileLegend : messages.splitOrderHint}
            </Typography.Text>
          </div>
        ) : file ? (
          <Typography.Text type="secondary">{messages.splitPreviewUnavailable}</Typography.Text>
        ) : null}

        {!preview && (
          <Collapse
            ghost
            className="rp-advanced-collapse"
            items={[
              {
                key: "split-adv",
                label: messages.splitAdvanced,
                children: (
                  <div className="rp-split-adv-body">
                    <div className="rp-split-adv-fields">
                      <div className="rp-split-field">
                        <Typography.Text>{messages.splitOverlap}</Typography.Text>
                        <div className="rp-overlap-inputs">
                          {(showParityEditors ? sides : [undefined]).map(rule => {
                            const side = rule?.layout ?? value;
                            const label = rule?.scope === "odd" ? messages.splitOdd : messages.splitEven;
                            return (
                              <label key={rule?.scope ?? "all"}>
                                {rule && <span>{label}</span>}
                                <InputNumber
                                  aria-label={rule ? label + " " + messages.splitOverlap : messages.splitOverlap}
                                  aria-describedby={hintId + "-Overlap"}
                                  min={0}
                                  max={72}
                                  value={side.overlapPt}
                                  onChange={v => {
                                    const next = { ...side, overlapPt: Math.min(72, Math.max(0, Number(v) || 0)) };
                                    if (rule) updateSide(rule, next);
                                    else onChange(next);
                                  }}
                                />
                              </label>
                            );
                          })}
                        </div>
                        <Typography.Text type="secondary" id={hintId + "-Overlap"}>
                          {messages.splitOverlapHint}
                        </Typography.Text>
                      </div>
                      <label className="rp-split-field">
                        <Typography.Text>{messages.splitSkipPages}</Typography.Text>
                        <Input
                          aria-label={messages.splitSkipPages}
                          aria-describedby={hintId + "-SkipPages"}
                          placeholder={messages.splitSkipPlaceholder}
                          value={skipPages}
                          status={skipError ? "error" : undefined}
                          onChange={(e) => commit({ ...config, skipPages: e.target.value })}
                        />
                        <Typography.Text type="secondary" id={hintId + "-SkipPages"}>
                          {messages.splitSkipHint}
                        </Typography.Text>
                      </label>
                    </div>
                  </div>
                ),
              },
            ]}
          />
        )}

        {skipError && (
          <Typography.Text type="danger" data-testid="split-skip-error">
            {messages.splitSkipInvalid}
          </Typography.Text>
        )}
      </div>
    </div>
  );
}
