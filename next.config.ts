import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function config(phase: string): NextConfig {
  return {
    output: "export",
    trailingSlash: true,
    images: { unoptimized: true },
    // A page.preview.tsx is not a route during production static export.
    pageExtensions: [
      ...(phase === PHASE_DEVELOPMENT_SERVER ? ["preview.tsx"] : []),
      "tsx", "ts", "jsx", "js",
    ],
  };
}
