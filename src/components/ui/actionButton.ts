import type { ButtonHTMLAttributes, MouseEvent } from "react";

export interface ActionButtonOptions extends ButtonHTMLAttributes<HTMLButtonElement> {
  busy?: boolean;
}

/** Shared native button props for Button and IconButton: safe default type, focusable busy guard, and class merge. */
export function actionButtonProps(
  baseClass: string,
  {
    type = "button",
    busy = false,
    disabled,
    className,
    onClick,
    "aria-disabled": ariaDisabled,
    ...rest
  }: ActionButtonOptions,
): ButtonHTMLAttributes<HTMLButtonElement> {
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

  return {
    ...rest,
    type,
    disabled,
    "aria-disabled": resolvedAriaDisabled,
    className: className ? `${baseClass} ${className}` : baseClass,
    onClick: handleClick,
  };
}
