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
  variant?: "theme" | "surface" | "overlay";
}

/** One selected mode, with native button semantics and optional arrow shortcuts. */
export default function SegmentedControl<Value extends string>({
  label, options, value, onChange, variant, ...groupProps
}: SegmentedControlProps<Value>) {
  const index = options.findIndex(option => option.value === value);
  return (
    <div
      {...groupProps}
      data-segments={variant}
      role="group"
      aria-label={label}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button"));
        if (!(event.target instanceof HTMLButtonElement)) return;
        const index = buttons.indexOf(event.target);
        if (index < 0) return;

        const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
        let next: number;
        switch (event.key) {
          case "Home": next = 0; break;
          case "End": next = options.length - 1; break;
          case "ArrowLeft": next = index + (rtl ? 1 : -1); break;
          case "ArrowRight": next = index + (rtl ? -1 : 1); break;
          default: return;
        }
        event.preventDefault();
        next = Math.min(options.length - 1, Math.max(0, next));
        const option = options[next];
        if (!option) return;
        onChange(option.value);
        buttons[next]?.focus();
      }}
    >
      {variant && index >= 0 && (
        <span
          aria-hidden="true"
          className="segment-indicator"
          style={{ transform: `translateX(calc(${index * 100}% * var(--segment-direction, 1)))` }}
        />
      )}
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
