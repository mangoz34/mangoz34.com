"use client";

import type { ReactNode } from "react";

export interface Segment<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

export default function SegmentedControl<T extends string>({ label, options, value, onChange }: {
  label: string;
  options: readonly Segment<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="gallery-view-switch" role="group" aria-label={label}>
      {options.map(option => (
        <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
          {option.icon}{option.label}
        </button>
      ))}
    </div>
  );
}
