import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DesignPreview from "./DesignPreview";

export const metadata: Metadata = { title: "Design system", robots: { index: false, follow: false } };

export default function DesignPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <DesignPreview />;
}
