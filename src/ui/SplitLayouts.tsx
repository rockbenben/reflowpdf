import { useState } from "react";
import { Button, Dropdown, Input, Typography } from "antd";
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
}

export function SplitLayouts({ rules, resolve, active, layout, total, messages: m, onChange, go }: Props) {
  const [range, setRange] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const labels = { odd: m.splitOdd, even: m.splitEven, range: m.splitRange };
  const first = new Map<LayoutRule | undefined, number>();
  const available = new Set<number>();
  for (let page = 1; page <= total; page++) {
    const rule = resolve(page);
    if (!rule) available.add(page % 2);
    if (!first.has(rule)) first.set(rule, page);
  }

  function add(scope: SplitRule["scope"]) {
    const pages = range?.trim().replaceAll("，", ",");
    const rule = { scope, pages: scope === "range" ? pages : undefined, layout };
    let target = scope === "even" ? 2 : 1;
    if (scope === "range") {
      try {
        const numbers = parsePageRanges(pages ?? "", total);
        if (!numbers.size || [...numbers].some((n) => resolve(n)?.scope === "range")) {
          throw new Error();
        }
        target = numbers.values().next().value!;
      } catch {
        setError(true);
        return;
      }
    } else {
      while (target <= total && resolve(target)?.scope === "range") target += 2;
    }
    onChange([...rules, rule]);
    go(target);
    setRange(null);
  }

  return (
    <div className="rp-layouts">
      <div className="rp-layout-list">
        {[undefined, ...rules].map((rule, i) => {
          const label = rule ? rule.pages || labels[rule.scope] : m.splitDefault;
          return (
            <span className="rp-layout-choice" key={i} data-active={rule === active}>
              <button
                type="button"
                disabled={!first.has(rule)}
                aria-pressed={rule === active}
                onClick={() => go(first.get(rule)!)}
              >
                {label}
              </button>
              {rule && (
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
        })}
        <Dropdown
          trigger={["click"]}
          menu={{
            items: (["odd", "even", "range"] as const).map((scope) => ({
              key: scope,
              label: labels[scope],
              disabled: scope !== "range" && !available.has(scope === "odd" ? 1 : 0),
            })),
            onClick: ({ key }) => {
              if (key === "range") {
                setError(false);
                setRange("");
              } else add(key as "odd" | "even");
            },
          }}
        >
          <Button type="link" icon={<PlusOutlined />}>
            {m.splitAddLayout}
          </Button>
        </Dropdown>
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
              onPressEnter={() => add("range")}
              onKeyDown={(e) => {
                if (e.key === "Escape") setRange(null);
              }}
            />
            <Button type="primary" onClick={() => add("range")}>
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
      {(rules.length > 0 || range !== null) && (
        <Typography.Text type="secondary">{m.splitPriority}</Typography.Text>
      )}
    </div>
  );
}
