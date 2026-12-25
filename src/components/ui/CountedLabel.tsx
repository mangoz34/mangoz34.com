interface CountedLabelProps {
  label: string;
  count: number;
  variant: "album" | "city";
}

/** A text pair only. The surrounding button owns its name, focus and selection. */
export default function CountedLabel({ label, count, variant }: CountedLabelProps) {
  return (
    <span className="counted-label" data-variant={variant}>
      <bdi>{label}</bdi>{" "}
      <span className="label-count">{count}</span>
    </span>
  );
}
