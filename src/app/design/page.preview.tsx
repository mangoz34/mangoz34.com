import type { Metadata } from "next";
import PreviewGallery from "./preview-gallery";
import styles from "./preview.module.css";

export const metadata: Metadata = {
  title: "Mango UI preview",
  robots: { index: false, follow: false },
};

const swatches = [
  ["Background", "--bg"], ["Surface", "--surface"], ["Foreground", "--fg"],
  ["Muted", "--muted"], ["Rule", "--line"], ["Accent", "--accent"],
] as const;

export default function DesignPreview() {
  return (
    <>
      <section className="hero page-hero">
        <p className="eyebrow">Design reference / Local preview</p>
        <h1>Mango UI</h1>
        <p className="lead">Foundations, components and patterns from the portfolio itself.</p>
        <p className="muted">Use the header’s Light, System and Dark control to compare the live palette.</p>
      </section>
      <section className="section" aria-labelledby="mango-foundations">
        <p className="eyebrow">01 / Foundations</p>
        <h2 id="mango-foundations">Color and type</h2>
        <ul className={styles.swatches}>
          {swatches.map(([label, token]) => (
            <li key={token}>
              <span className={styles.swatch} style={{ background: `var(${token})` }} aria-hidden="true" />
              <strong>{label}</strong>
              <code>{token}</code>
            </li>
          ))}
        </ul>
        <h3>Building things, capturing moments.</h3>
        <p className="muted">Geist for reading, Geist Mono for metadata.</p>
      </section>
      <PreviewGallery />
    </>
  );
}
