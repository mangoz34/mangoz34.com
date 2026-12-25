"use client";

import { forwardRef } from "react";
import { actionButtonProps, type ActionButtonOptions } from "./actionButton";

export type ButtonProps = ActionButtonOptions;

/** Understated native text action. Keeps focus while busy and blocks duplicate activation. */
const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(props, ref) {
  return <button {...actionButtonProps("gallery-retry", props)} ref={ref} />;
});

export default Button;
