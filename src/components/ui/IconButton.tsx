"use client";

import { forwardRef } from "react";
import { actionButtonProps, type ActionButtonOptions } from "./actionButton";

export interface IconButtonProps extends Omit<ActionButtonOptions, "aria-label"> {
  label: string;
}

/** Native icon-only action with required accessible name, ref forwarding, and overlay focus treatment. */
const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, ...props },
  ref,
) {
  return <button {...actionButtonProps("ui-icon-button", props)} aria-label={label} ref={ref} />;
});

export default IconButton;
