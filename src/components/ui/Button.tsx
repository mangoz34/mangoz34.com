"use client";

import { forwardRef, type ButtonHTMLAttributes, type MouseEvent } from "react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  busy?: boolean;
}

/** Understated native text action. Keeps focus while busy and blocks duplicate activation. */
const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    type = "button",
    busy = false,
    disabled,
    className,
    onClick,
    "aria-disabled": ariaDisabled,
    ...rest
  },
  ref,
) {
  const inactive = Boolean(
    disabled || busy || ariaDisabled === true || ariaDisabled === "true",
  );
  const resolvedAriaDisabled = busy ? true : ariaDisabled;

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (inactive) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      disabled={disabled}
      aria-disabled={resolvedAriaDisabled}
      className={className ? `gallery-retry ${className}` : "gallery-retry"}
      onClick={handleClick}
    />
  );
});

export default Button;
