"use client";

import { useRef } from "react";
import type { IconType } from "react-icons";
import SegmentedControl from "../ui/SegmentedControl";

type ModeOption = { icon: IconType; name: string };
const values = ["first", "second"] as const;

interface ModeSwitchProps {
  label: string;
  variant: "surface" | "overlay";
  options: [ModeOption, ModeOption];
  second: boolean;
  onChange: (second: boolean) => void;
}

export default function ModeSwitch({ label, variant, options, second, onChange }: ModeSwitchProps) {
  const pointer = useRef<{ id: number; x: number } | null>(null);
  const suppressClick = useRef(false);

  return (
    <SegmentedControl
      className="mode-switch"
      label={label}
      variant={variant}
      value={second ? "second" : "first"}
      options={options.map(({ icon: Icon, name }, index) => ({
        value: values[index],
        label: name,
        content: <Icon aria-hidden="true" />,
      }))}
      onChange={(value) => onChange(value === "second")}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        suppressClick.current = false;
        pointer.current = { id: event.pointerId, x: event.clientX };
        const target = event.target instanceof Element && event.target.closest("button");
        (target || event.currentTarget).setPointerCapture(event.pointerId);
      }}
      onClickCapture={(event) => {
        // A drag can dispatch a click on the starting button. Never suppress a keyboard click.
        if (event.detail > 0 && suppressClick.current) {
          suppressClick.current = false;
          event.stopPropagation();
        }
      }}
      onPointerCancel={(event) => {
        if (pointer.current?.id === event.pointerId) pointer.current = null;
      }}
      onLostPointerCapture={(event) => {
        if (pointer.current?.id === event.pointerId) pointer.current = null;
      }}
      onPointerUp={(event) => {
        if (pointer.current?.id !== event.pointerId) return;
        const distance = event.clientX - pointer.current.x;
        pointer.current = null;
        if (Math.abs(distance) > 16) {
          suppressClick.current = true;
          const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
          onChange(rtl ? distance < 0 : distance > 0);
        }
      }}
    />
  );
}
