import type { ReactNode, Ref } from "react";

interface SectionHeadProps {
  title: string;
  id?: string;
  tabIndex?: number;
  headingRef?: Ref<HTMLHeadingElement>;
  className?: string;
  children?: ReactNode;
}

export default function SectionHead({
  title,
  id,
  tabIndex,
  headingRef,
  className,
  children,
}: SectionHeadProps) {
  return (
    <div className={className ? `section-head ${className}` : "section-head"}>
      <h2 id={id} tabIndex={tabIndex} ref={headingRef}>
        {title}
      </h2>
      {children}
    </div>
  );
}
