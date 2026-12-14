import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Button, Collapse, Input, InputNumber, Space, Switch, Typography } from "antd";
import {
  buildColumnOrder,
  detectColumnCuts,
  evenCuts,
  parsePageRanges,
  type ColumnSplitOptions,
} from "../engine/columnSplit.js";
import type { TextItem } from "../engine/segment.js";
import type { Messages } from "./messages.js";

export interface ColumnSplitConfig extends Required<ColumnSplitOptions> {}

export const DEFAULT_SPLIT_CONFIG: ColumnSplitConfig = {
  columns: 3,
  rows: 1,
  colCuts: evenCuts(3),
  rowCuts: evenCuts(1),
  overlapPt: 0,
  skipPages: "",
  rtl: false,
  oddLastColFirst: false,
};

export interface ColumnSplitEditorProps {
  file: File | null;
  value: ColumnSplitConfig;
  onChange: (next: ColumnSplitConfig) => void;
  messages: Messages;
}

const MIN_LINE_GAP = 0.02;

interface PdfViewportLike {
  width: number;
  height: number;
  transform: number[];
}

interface PdfPageLike {
  getViewport(opts: { scale: number }): PdfViewportLike;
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

export function ColumnSplitEditor({ file, value, onChange, messages }: ColumnSplitEditorProps) {
  const [numPages, setNumPages] = useState(0);
  const [pageNo, setPageNo] = useState(1);
  const [previewReady, setPreviewReady] = useState(false);
  const [detectNotice, setDetectNotice] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const docRef = useRef<PdfDocLike | null>(null);
  const utilRef = useRef<{ transform(m1: number[], m2: number[]): number[] } | null>(null);
  const renderQueueRef = useRef<Promise<void>>(Promise.resolve());
  const valueRef = useRef(value);
  valueRef.current = value;

  const skipError = useMemo(() => {
    try {
      parsePageRanges(value.skipPages);
      return false;
    } catch {
      return true;
    }
  }, [value.skipPages]);

  const skippedSet = useMemo(() => {
    try {
      return parsePageRanges(value.skipPages);
    } catch {
      return new Set<number>();
    }
  }, [value.skipPages]);

  // Load PDF document lazily via pdf.js whenever the file changes.
  useEffect(() => {
    let cancelled = false;
    let loadingTask: { promise: Promise<PdfDocLike>; destroy: () => Promise<void> } | null = null;
    docRef.current = null;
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
        const scale = Math.min(1400 / Math.max(1, v1.width), 1400 / Math.max(1, v1.height));
        const vp = page.getViewport({ scale });
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setPreviewReady(false);
          return;
        }
        canvas.width = Math.max(1, Math.round(vp.width));
        canvas.height = Math.max(1, Math.round(vp.height));
        await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
        page.cleanup?.();
      })
      .catch(() => {
        if (!cancelled) setPreviewReady(false);
      });

    return () => {
      cancelled = true;
    };
  }, [previewReady, pageNo, numPages]);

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
    setDetectNotice(null);
    try {
      const page = await doc.getPage(pageNo);
      const vp = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      const items: TextItem[] = [];
      for (const it of content.items) {
        if (!it.str?.trim() || !it.transform || typeof it.width !== "number" || typeof it.height !== "number") {
          continue;
        }
        const tx = util.transform(vp.transform, it.transform);
        const x0 = tx[4];
        const baselineY = tx[5];
        items.push({
          x0,
          y0: baselineY - it.height,
          x1: x0 + it.width,
          y1: baselineY,
          str: it.str,
        });
      }
      page.cleanup?.();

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
      setDetectNotice(messages.splitAutoDetectNone);
    }
  }, [pageNo, onChange, messages.splitAutoDetectNone]);

  // Compute tile reading-order badges for the currently previewed page.
  const tileBadges = useMemo(() => {
    if (!previewReady || skippedSet.has(pageNo)) return [];
    const nCols = Math.max(1, value.colCuts.length - 1);
    const nRows = Math.max(1, value.rowCuts.length - 1);
    const colOrder = buildColumnOrder(nCols, {
      rtl: value.rtl,
      oddLastColFirst: value.oddLastColFirst,
      pageNum1: pageNo,
    });
    const out: Array<{ order: number; leftPct: number; topPct: number }> = [];
    let order = 1;
    for (const c of colOrder) {
      for (let r = 0; r < nRows; r++) {
        out.push({
          order: order++,
          leftPct: value.colCuts[c] * 100,
          topPct: value.rowCuts[r] * 100,
        });
      }
    }
    return out;
  }, [previewReady, skippedSet, pageNo, value.colCuts, value.rowCuts, value.rtl, value.oddLastColFirst]);

  return (
    <div className="rp-split-editor" data-testid="split-editor">
      <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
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

        {previewReady && numPages > 0 && (
          <>
            <Typography.Text type="secondary">{messages.splitDragHint}</Typography.Text>
            <div className="rp-split-toolbar">
              <Space size="small" wrap>
                <Button
                  size="small"
                  disabled={pageNo <= 1}
                  onClick={() => setPageNo((p) => Math.max(1, p - 1))}
                >
                  {messages.splitPrev}
                </Button>
                <Typography.Text className="rp-split-pagenum">
                  {pageNo} / {numPages}
                </Typography.Text>
                <Button
                  size="small"
                  disabled={pageNo >= numPages}
                  onClick={() => setPageNo((p) => Math.min(numPages, p + 1))}
                >
                  {messages.splitNext}
                </Button>
              </Space>
              <Space size="small" wrap>
                <Button size="small" onClick={handleAutoDetect}>
                  {messages.splitAutoDetect}
                </Button>
                <Button
                  size="small"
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
            </div>

            {detectNotice && <Alert type="info" showIcon title={detectNotice} />}

            <div className="rp-split-stage" data-testid="split-stage">
              <canvas ref={canvasRef} />
              {tileBadges.map((b) => (
                <span
                  key={`badge-${b.order}`}
                  className="rp-tile-badge"
                  style={{ left: `${b.leftPct}%`, top: `${b.topPct}%` }}
                >
                  {b.order}
                </span>
              ))}
              {value.colCuts.map((c, idx) => (
                <div
                  key={`v-${idx}`}
                  role="slider"
                  tabIndex={0}
                  aria-label={`Column cut ${idx + 1}`}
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
                />
              ))}
              {value.rowCuts.map((c, idx) => (
                <div
                  key={`h-${idx}`}
                  role="slider"
                  tabIndex={0}
                  aria-label={`Row cut ${idx + 1}`}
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
                />
              ))}
            </div>
          </>
        )}

        <Collapse
          ghost
          items={[
            {
              key: "split-adv",
              label: messages.splitAdvanced,
              children: (
                <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
                  <div className="rp-split-controls">
                    <label className="rp-split-field">
                      <Typography.Text>{messages.splitOverlap}</Typography.Text>
                      <InputNumber
                        aria-label={messages.splitOverlap}
                        min={0}
                        max={72}
                        value={value.overlapPt}
                        onChange={(v) => {
                          const ov = Math.min(72, Math.max(0, Number(v) || 0));
                          onChange({ ...value, overlapPt: ov });
                        }}
                      />
                    </label>
                    <label className="rp-split-field rp-split-skip">
                      <Typography.Text>{messages.splitSkipPages}</Typography.Text>
                      <Input
                        aria-label={messages.splitSkipPages}
                        placeholder={messages.splitSkipPlaceholder}
                        value={value.skipPages}
                        status={skipError ? "error" : undefined}
                        onChange={(e) => onChange({ ...value, skipPages: e.target.value })}
                      />
                    </label>
                  </div>
                  <div className="rp-split-toggles">
                    <Space size="small">
                      <Switch
                        aria-label={messages.splitRtl}
                        checked={value.rtl}
                        onChange={(checked) => onChange({ ...value, rtl: checked })}
                      />
                      <Typography.Text>{messages.splitRtl}</Typography.Text>
                    </Space>
                    <Space size="small">
                      <Switch
                        aria-label={messages.splitOddCover}
                        checked={value.oddLastColFirst}
                        onChange={(checked) => onChange({ ...value, oddLastColFirst: checked })}
                      />
                      <Typography.Text>{messages.splitOddCover}</Typography.Text>
                    </Space>
                  </div>
                </Space>
              ),
            },
          ]}
        />

        {skipError && (
          <Typography.Text type="danger" data-testid="split-skip-error">
            {messages.splitSkipInvalid}
          </Typography.Text>
        )}
      </Space>
    </div>
  );
}
