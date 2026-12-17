"use client";

import { useEffect, useState } from "react";
import styles from "../preview.module.css";

const pigments = ["--fg", "--muted", "--accent"] as const;
const layers = ["--bg", "--surface"] as const;
const minimum = 4.5;

// The palette currently contains opaque sRGB hex values. A future color
// syntax is reported as unmeasured instead of producing a misleading ratio.
function luminance(value: string) {
  const hex = value.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (!hex) return null;
  const full = hex.length === 3 ? [...hex].map(char => char + char).join("") : hex;
  const [r, g, b] = [0, 2, 4].map(i => {
    const v = Number.parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  });
  return r * .2126 + g * .7152 + b * .0722;
}

function readPairs() {
  const palette = getComputedStyle(document.documentElement);
  return pigments.flatMap(text => layers.map(background => {
    const a = luminance(palette.getPropertyValue(text));
    const b = luminance(palette.getPropertyValue(background));
    return {
      text, background,
      ratio: a === null || b === null ? null : (Math.max(a, b) + .05) / (Math.min(a, b) + .05),
    };
  }));
}

export default function ContrastCheck() {
  const [pairs, setPairs] = useState<ReturnType<typeof readPairs>>([]);
  useEffect(() => {
    const refresh = () => setPairs(readPairs());
    const queries = window.matchMedia("(prefers-color-scheme: dark)");
    const observer = new MutationObserver(refresh);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    queries.addEventListener("change", refresh);
    refresh();
    return () => {
      observer.disconnect();
      queries.removeEventListener("change", refresh);
    };
  }, []);

  return (
    <details className={styles.disclosure}>
      <summary>Check text contrast</summary>
      <p className="muted">
        Normal-text reference: 4.5:1. These ratios measure solid palette pairs, not every control or state.
      </p>
      {pairs.length > 0 && (
        <table className={styles.contrast}>
          <caption className={styles.contrastCaption}>Contrast ratios for the current theme</caption>
          <thead>
            <tr><th scope="col">Text / surface</th><th scope="col">Ratio</th><th scope="col">4.5:1</th></tr>
          </thead>
          <tbody>
            {pairs.map(({ text, background, ratio }) => (
              <tr key={text + background}>
                <th scope="row"><code>{text}</code> <span aria-hidden="true">/</span> <code>{background}</code></th>
                <td>{ratio === null ? "—" : `${ratio.toFixed(2)}:1`}</td>
                <td>{ratio === null ? "Not measured" : ratio >= minimum ? "Meets" : "Below"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </details>
  );
}
