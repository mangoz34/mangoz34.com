"use client";

import { useRef } from "react";
import type { IconType } from "react-icons";
import SegmentedControl from "../ui/SegmentedControl";

export type ModeOption = { icon: IconType; name: string };
const values = ["first", "second"] as const;
export const DRAG_THRESHOLD_PX = 16;

export interface ModeSwitchDragController {
  pointerDown(event: { isPrimary: boolean; button: number; pointerId: number; clientX: number }): boolean;
  pointerUp(event: { pointerId: number; clientX: number }, onChange: (second: boolean) => void, rtl?: boolean): boolean;
  cancel(pointerId: number): void;
  shouldSuppressClick(detail: number): boolean;
}

export function createModeSwitchDrag(): ModeSwitchDragController {
  let pointer: { id: number; x: number } | null = null;
  let suppressClick = false;
  return {
    pointerDown({ isPrimary, button, pointerId, clientX }) {
      if (!isPrimary || button !== 0) return false;
      suppressClick = false;
      pointer = { id: pointerId, x: clientX };
      return true;
    },
    pointerUp({ pointerId, clientX }, onChange, rtl = false) {
      if (pointer?.id !== pointerId) return false;
      const distance = clientX - pointer.x;
      pointer = null;
      if (Math.abs(distance) > DRAG_THRESHOLD_PX) {
        suppressClick = true;
        onChange(rtl ? distance < 0 : distance > 0);
        return true;
      }
      return false;
    },
    cancel(pointerId) {
      if (pointer?.id === pointerId) pointer = null;
    },
    shouldSuppressClick(detail) {
      // A drag can dispatch a click on the starting button. Never suppress a keyboard click.
      if (detail > 0 && suppressClick) {
        suppressClick = false;
        return true;
      }
      return false;
    },
  };
}

interface ModeSwitchProps {
  variant: "surface" | "overlay";
  label: string;
  options: [ModeOption, ModeOption];
  second: boolean;
  onChange: (second: boolean) => void;
}

export default function ModeSwitch({ label, variant, options, second, onChange }: ModeSwitchProps) {
  const drag = useRef<ModeSwitchDragController | null>(null);
  if (!drag.current) drag.current = createModeSwitchDrag();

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
        if (!drag.current?.pointerDown(event)) return;
        const target = event.target instanceof Element && event.target.closest("button");
        (target || event.currentTarget).setPointerCapture(event.pointerId);
      }}
      onClickCapture={(event) => {
        if (drag.current?.shouldSuppressClick(event.detail)) {
          event.stopPropagation();
        }
      }}
      onPointerCancel={(event) => {
        drag.current?.cancel(event.pointerId);
      }}
      onLostPointerCapture={(event) => {
        drag.current?.cancel(event.pointerId);
      }}
      onPointerUp={(event) => {
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
        drag.current?.pointerUp(event, onChange, rtl);
      }}
    />
  );
}
