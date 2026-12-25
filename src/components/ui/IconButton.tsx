"use client";

import { forwardRef, type ButtonHTMLAttributes, type MouseEvent } from "react";

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  label: string;
  busy?: boolean;
}

/** Native icon-only action with required accessible name, ref forwarding, and lightbox focus treatment. */
const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    label,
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
      aria-label={label}
      aria-disabled={resolvedAriaDisabled}
      className={className ? `lightbox-btn ${className}` : "lightbox-btn"}
      onClick={handleClick}
    />
  );
});

export default IconButton;
