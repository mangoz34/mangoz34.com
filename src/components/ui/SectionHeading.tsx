import type { ReactNode, Ref } from "react";

interface SectionHeadingProps {
  title: string;
  id?: string;
  className?: string;
  headingRef?: Ref<HTMLHeadingElement>;
  children?: ReactNode;
}

/** Keep controls beside the heading so they retain their own accessible names. */
export default function SectionHeading({
  title, id, className, headingRef, children,
}: SectionHeadingProps) {
  return (
    <div className={className ? `section-head ${className}` : "section-head"}>
      <h2 id={id} ref={headingRef} tabIndex={headingRef ? -1 : undefined}>{title}</h2>
      {children}
    </div>
  );
}
