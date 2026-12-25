import type { ReactNode } from "react";

export interface EmptyStateProps {
  icon?: ReactNode;
  title?: string;
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** Editorial empty collection state preserving existing gallery-empty markup and styling. */
export default function EmptyState({
  icon,
  title,
  description,
  children,
  className,
}: EmptyStateProps) {
  return (
    <div className={className ? `gallery-empty ${className}` : "gallery-empty"}>
      {icon && (
        <div className="gallery-empty-frame" aria-hidden="true">
          {icon}
        </div>
      )}
      {children ?? (
        <>
          {title && <p className="gallery-empty-title">{title}</p>}
          {description && <p className="muted">{description}</p>}
        </>
      )}
    </div>
  );
}
