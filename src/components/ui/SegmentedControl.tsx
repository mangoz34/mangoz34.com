"use client";

import type { HTMLAttributes, ReactNode } from "react";

export interface Segment<Value extends string> {
  value: Value;
  label: string;
  title?: string;
  content: ReactNode;
}

interface SegmentedControlProps<Value extends string>
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "onChange" | "onKeyDown" | "role"> {
  label: string;
  options: readonly Segment<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  indicator?: ReactNode;
}

export function nextSegmentIndex(
  currentIndex: number,
  key: string,
  count: number,
  rtl = false,
): number | null {
  if (count <= 0 || currentIndex < 0) return null;
  let next: number;
  switch (key) {
    case "Home": next = 0; break;
    case "End": next = count - 1; break;
    case "ArrowLeft": next = currentIndex + (rtl ? 1 : -1); break;
    case "ArrowRight": next = currentIndex + (rtl ? -1 : 1); break;
    default: return null;
  }
  return Math.min(count - 1, Math.max(0, next));
}

/** One selected mode, with native button semantics and optional arrow shortcuts. */
export default function SegmentedControl<Value extends string>({
  label, options, value, onChange, indicator, ...groupProps
}: SegmentedControlProps<Value>) {
  return (
    <div
      {...groupProps}
      role="group"
      aria-label={label}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button"));
        if (!(event.target instanceof HTMLButtonElement)) return;
        const index = buttons.indexOf(event.target);
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
        const next = nextSegmentIndex(index, event.key, options.length, rtl);
        if (next === null) return;
        event.preventDefault();
        const option = options[next];
        if (!option) return;
        onChange(option.value);
        buttons[next]?.focus();
      }}
    >
      {indicator}
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          title={option.title ?? option.label}
          aria-label={option.label}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.content}
        </button>
      ))}
    </div>
  );
}
