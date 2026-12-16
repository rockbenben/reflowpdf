import { useId, useRef, useState, type PointerEvent } from "react";
import { HolderOutlined } from "@ant-design/icons";
import { Radio } from "antd";
import { buildTileOrder, type SplitLayout } from "../engine/columnSplit.js";
import type { Messages } from "./messages.js";

type Layout = Required<SplitLayout>;

export function tileName(id: number, { columns, rows }: Layout) {
  const letter = String.fromCharCode(65 + id % columns);
  return rows === 1 ? letter : letter + (Math.floor(id / columns) + 1);
}

export function customOrder(layout: Layout) {
  return layout.rows === 1 ? layout.columnOrder : layout.tileOrder;
}

// Preserve existing coordinates when the grid changes. New tiles follow in column order.
export function resizeOrder(previous: Layout, next: Layout): Layout {
  if (previous.columns === next.columns && previous.rows === next.rows) return next;
  if (!customOrder(previous).length) return next;
  const { columns, rows } = next;
  const order = new Set<number>();
  for (const id of customOrder(previous)) {
    const column = id % previous.columns;
    const row = Math.floor(id / previous.columns);
    if (column < columns && row < rows) order.add(row * columns + column);
  }
  for (const id of buildTileOrder(columns, rows, {}, 1)) order.add(id);
  return { ...next, columnOrder: rows === 1 ? [...order] : [], tileOrder: rows > 1 ? [...order] : [] };
}

interface Props {
  value: Layout;
  sharedHintId?: string;
  groupLabel?: string;
  messages: Messages;
  onChange: (layout: Required<SplitLayout>) => void;
}

export function ReadingOrder({ value, sharedHintId, groupLabel, messages: m, onChange }: Props) {
  const hint = useId();
  const mode = customOrder(value).length ? "custom" : value.rtl && value.columns > 1 ? "rtl" : "ltr";
  const order = buildTileOrder(value.columns, value.rows, value, 1);
  const [selected, setSelected] = useState<number | null>(null);
  const [motion, setMotion] = useState<{ id: number; dx: number; dy: number; target: number } | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);

  function change(next: number[], rtl = false) {
    setSelected(null);
    onChange({
      ...value, rtl, oddLastColFirst: false,
      columnOrder: value.rows === 1 ? next : [],
      tileOrder: value.rows > 1 ? next : [],
    });
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= order.length) return;
    const next = order.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    change(next);
  }

  function dragOver(e: PointerEvent<HTMLButtonElement>, id: number) {
    const start = drag.current;
    if (!start || start.id !== e.pointerId || !e.currentTarget.hasPointerCapture?.(e.pointerId)) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!start.moved && Math.hypot(dx, dy) < 5) return;
    start.moved = true;
    const slots = list.current!.children;
    let closest = 0;
    let distance = Infinity;
    Array.from(slots).forEach((slot, index) => {
      const rect = slot.getBoundingClientRect();
      const d = Math.hypot(e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2);
      if (d < distance) {
        closest = index;
        distance = d;
      }
    });
    setMotion({ id, dx, dy, target: closest });
  }

  return (
    <div className="rp-order">
      <span className="rp-split-label">{m.splitOrder}</span>
      <Radio.Group
        aria-label={groupLabel ?? m.splitOrder}
        disabled={value.columns * value.rows === 1}
        value={mode}
        optionType="button"
        options={[
          { value: "ltr", label: value.columns === 1 ? m.splitDefault : m.splitLtr },
          ...(value.columns === 1 ? [] : [{ value: "rtl", label: m.splitRtl }]),
          { value: "custom", label: m.splitCustom },
        ]}
        onChange={e => change(e.target.value === "custom" ? order : [], e.target.value === "rtl")}
      />
      {mode === "custom" && (
        <>
          <div ref={list} className="rp-order-list" dir="ltr" aria-live="polite">
            {order.map((id, i) => (
              <span key={id} data-target={motion?.target === i}>
                <button
                  type="button"
                  style={motion?.id === id ? { transform: `translate(${motion.dx}px, ${motion.dy}px)` } : undefined}
                  aria-describedby={sharedHintId ?? hint}
                  aria-pressed={selected === i}
                  onKeyDown={e => {
                    if (e.key === "Escape") setSelected(null);
                    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                    e.preventDefault();
                    move(i, i + (e.key === "ArrowLeft" ? -1 : 1));
                  }}
                  onClick={e => {
                    if (e.detail && drag.current?.moved) return;
                    if (selected === null) setSelected(i);
                    else if (selected === i) setSelected(null);
                    else move(selected, i);
                  }}
                  onPointerDown={e => {
                    if (!e.isPrimary || e.button !== 0) return;
                    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                  }}
                  onPointerMove={e => dragOver(e, id)}
                  onPointerUp={e => {
                    if (drag.current?.id !== e.pointerId || !motion) return;
                    setMotion(null);
                    if (motion.target !== i) move(i, motion.target);
                  }}
                  onLostPointerCapture={() => setMotion(null)}
                >
                  <HolderOutlined aria-hidden="true" />
                  {tileName(id, value)}
                </button>
              </span>
            ))}
          </div>
          {!sharedHintId && (
            <span id={hint} className="rp-order-hint">{value.rows > 1 ? m.splitTileHint : m.splitMoveHint}</span>
          )}
        </>
      )}
    </div>
  );
}
