import { useState } from "react";
import { Button, Input, Switch, Typography } from "antd";
import { CloseOutlined, PlusOutlined } from "@ant-design/icons";
import { parsePageRanges, type SplitLayout, type SplitRule } from "../engine/columnSplit.js";
import type { Messages } from "./messages.js";

export type LayoutRule = SplitRule & { layout: Required<SplitLayout> };

interface Props {
  rules: LayoutRule[];
  resolve: (page: number) => LayoutRule | undefined;
  active?: LayoutRule;
  layout: Required<SplitLayout>;
  total: number;
  messages: Messages;
  onChange: (rules: LayoutRule[]) => void;
  go: (page: number) => void;
  onToggle: (enabled: boolean) => void;
}

export function SplitLayouts({ rules, resolve, active, layout, total, messages: m, onChange, go, onToggle }: Props) {
  const [range, setRange] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const parity = rules.some(rule => rule.scope !== "range");
  const ranges = rules.filter(rule => rule.scope === "range");
  const first = new Map<LayoutRule | undefined, number>();
  for (let page = 1; ranges.length && page <= total; page++) {
    const rule = resolve(page);
    const rangeRule = rule?.scope === "range" ? rule : undefined;
    if (!first.has(rangeRule)) first.set(rangeRule, page);
  }

  function addRange() {
    const pages = range?.trim().replaceAll("，", ",");
    let target: number;
    try {
      const numbers = parsePageRanges(pages ?? "", total);
      if (!numbers.size || [...numbers].some(n => resolve(n)?.scope === "range")) {
        throw new Error();
      }
      target = numbers.values().next().value!;
    } catch {
      setError(true);
      return;
    }
    onChange([...rules, { scope: "range", pages, layout: active?.layout ?? layout }]);
    go(target);
    setRange(null);
  }

  function choice(rule: LayoutRule | undefined) {
    const label = rule?.pages || m.splitDefault;
    const selected = rule === (active?.scope === "range" ? active : undefined);
    return (
      <span className="rp-layout-choice" key={label} data-active={selected}>
        <button
          type="button"
          disabled={!first.has(rule)}
          aria-pressed={selected}
          onClick={() => go(first.get(rule)!)}
        >
          {label}
        </button>
        {rule?.scope === "range" && (
          <button
            type="button"
            aria-label={m.splitRemove + " " + label}
            onClick={() => onChange(rules.filter((r) => r !== rule))}
          >
            <CloseOutlined />
          </button>
        )}
      </span>
    );
  }

  return (
    <div className="rp-layouts">
      <div className="rp-layout-list">
        <label className="rp-switch rp-parity">
          <Switch checked={parity} aria-label={m.splitParity} onChange={onToggle} />
          {m.splitParity}
        </label>
        {first.has(undefined) && choice(undefined)}
        {ranges.map(choice)}
        {total > 0 && (
          <Button type="link" icon={<PlusOutlined />} aria-expanded={range !== null}
            onClick={() => { setError(false); setRange(range === null ? "" : null); }}>
            {m.splitRange}
          </Button>
        )}
      </div>
      {range !== null && (
        <>
          <div className="rp-layout-range">
            <Input
              autoFocus
              aria-label={m.splitRange}
              placeholder={m.splitSkipPlaceholder}
              value={range}
              status={error ? "error" : undefined}
              onChange={(e) => {
                setRange(e.target.value);
                setError(false);
              }}
              onPressEnter={addRange}
              onKeyDown={(e) => {
                if (e.key === "Escape") setRange(null);
              }}
            />
            <Button type="primary" onClick={addRange}>
              {m.splitAdd}
            </Button>
            <Button type="text" aria-label={m.cancel} icon={<CloseOutlined />} onClick={() => setRange(null)} />
          </div>
          {error && (
            <Typography.Text role="alert" type="danger">
              {m.splitRangeError}
            </Typography.Text>
          )}
        </>
      )}
      {(ranges.length > 0 || range !== null) && (
        <Typography.Text type="secondary">{m.splitPriority}</Typography.Text>
      )}
    </div>
  );
}
