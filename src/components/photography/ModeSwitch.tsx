"use client";

import { useRef } from "react";
import type { IconType } from "react-icons";

type ModeOption = { icon: IconType; name: string };

interface ModeSwitchProps {
  label: string;
  options: [ModeOption, ModeOption];
  second: boolean;
  onChange: (second: boolean) => void;
}

export default function ModeSwitch({ label, options, second, onChange }: ModeSwitchProps) {
  const modeDragged = useRef(false);
  const modeStart = useRef<number | null>(null);

  return (
    <div
      className="mode-switch"
      role="group"
      aria-label={label}
      data-second={second}
      onPointerDown={(event) => {
        if (!event.isPrimary) return;
        modeDragged.current = false;
        modeStart.current = event.clientX;
        (event.target as Element).setPointerCapture(event.pointerId);
      }}
      onClickCapture={(event) => {
        // A touch drag can also dispatch a click on the starting button.
        if (modeDragged.current && event.detail > 0) event.stopPropagation();
      }}
      onPointerCancel={() => { modeStart.current = null; }}
      onPointerUp={(event) => {
        if (!event.isPrimary || modeStart.current === null) return;
        const distance = event.clientX - modeStart.current;
        modeStart.current = null;
        if (Math.abs(distance) > 16) {
          modeDragged.current = true;
          onChange(distance > 0);
        }
      }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const next = event.key === "ArrowRight";
        onChange(next);
        event.currentTarget.querySelectorAll("button")[next ? 1 : 0].focus();
      }}
    >
      {options.map(({ icon: Icon, name }, index) => (
        <button
          key={name}
          type="button"
          title={name}
          aria-label={name}
          aria-pressed={second === (index === 1)}
          onClick={() => onChange(index === 1)}
        >
          <Icon aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
