import { useId, useRef, useState, type PointerEvent } from "react";
import { HolderOutlined } from "@ant-design/icons";
import { Radio } from "antd";
import { buildColumnOrder, type SplitLayout } from "../engine/columnSplit.js";
import type { Messages } from "./messages.js";

export const columnName = (column: number) => String.fromCharCode(65 + column);

interface Props {
  value: Required<SplitLayout>;
  messages: Messages;
  onChange: (layout: Required<SplitLayout>) => void;
}

export function ReadingOrder({ value, messages: m, onChange }: Props) {
  const hint = useId();
  const mode = value.columnOrder.length ? "custom" : value.rtl ? "rtl" : "ltr";
  const order = buildColumnOrder(value.columns, { ...value, pageNum1: 1 });
  const [selected, setSelected] = useState<number | null>(null);
  const [motion, setMotion] = useState<{ column: number; dx: number; dy: number; target: number } | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);

  function change(columnOrder: number[], rtl = false) {
    setSelected(null);
    onChange({ ...value, rtl, oddLastColFirst: false, columnOrder });
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= order.length) return;
    const next = order.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    change(next);
  }

  function dragOver(e: PointerEvent<HTMLButtonElement>, column: number) {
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
    setMotion({ column, dx, dy, target: closest });
  }

  return (
    <div className="rp-order">
      <span className="rp-split-label">{m.splitOrder}</span>
      <Radio.Group
        aria-label={m.splitOrder}
        value={mode}
        optionType="button"
        options={[
          { value: "ltr", label: m.splitLtr },
          { value: "rtl", label: m.splitRtl },
          { value: "custom", label: m.splitCustom },
        ]}
        onChange={e => change(e.target.value === "custom" ? order : [], e.target.value === "rtl")}
      />
      {mode === "custom" && (
        <>
          <div ref={list} className="rp-order-list" dir="ltr" aria-live="polite">
            {order.map((column, i) => (
              <span key={column} data-target={motion?.target === i}>
                <button
                  type="button"
                  style={motion?.column === column ? { transform: `translate(${motion.dx}px, ${motion.dy}px)` } : undefined}
                  aria-describedby={hint}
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
                  onPointerMove={e => dragOver(e, column)}
                  onPointerUp={e => {
                    if (drag.current?.id !== e.pointerId || !motion) return;
                    setMotion(null);
                    if (motion.target !== i) move(i, motion.target);
                  }}
                  onLostPointerCapture={() => setMotion(null)}
                >
                  <HolderOutlined aria-hidden="true" />
                  {columnName(column)}
                </button>
              </span>
            ))}
          </div>
          <span id={hint} className="rp-order-hint">{m.splitMoveHint}</span>
        </>
      )}
    </div>
  );
}
