import type { Metadata } from "next";
import CountedLabel from "../../components/ui/CountedLabel";
import ContrastCheck from "./_lab/contrast-check";
import ContentTabs from "./_lab/content-tabs";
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
        <p className="lead">A workbench for the portfolio’s palette, controls and photography patterns.</p>
        <nav aria-label="Design lab sections" className={styles.jump}>
          <a href="#mango-foundations">01 Foundations</a>
          <a href="#mango-components">02 Components</a>
          <a href="#mango-patterns">03 Patterns</a>
        </nav>
      </section>
      <section className="section" aria-labelledby="mango-foundations">
        <p className="eyebrow">01 / Foundations</p>
        <h2 id="mango-foundations">Color and type</h2>
        <p className="muted">Switch Light, System or Dark in the header to inspect the current palette.</p>
        <ul className={styles.swatches}>
          {swatches.map(([label, token]) => (
            <li key={token}>
              <span className={styles.swatch} style={{ background: `var(${token})` }} aria-hidden="true" />
              <strong>{label}</strong>
              <code>{token}</code>
            </li>
          ))}
        </ul>
        <dl className={styles.typeSpecimens}>
          <div>
            <dt className="eyebrow">Display / Geist</dt>
            <dd className={styles.displaySample}>Building things, capturing moments.</dd>
          </div>
          <div>
            <dt className="eyebrow">Body / Geist</dt>
            <dd className="muted">The space around an image is part of how you see it.</dd>
          </div>
          <div>
            <dt className="eyebrow">Metadata / Geist Mono</dt>
            <dd><code>35 mm · ƒ/2.8 · 1/250 s</code></dd>
          </div>
        </dl>
        <h3 id="metadata-roles">Counts and dates</h3>
        <dl className={styles.typeSpecimens} aria-labelledby="metadata-roles">
          <div>
            <dt>Section totals</dt>
            <dd><span className="date">03 items</span> / <span className="date">12 frames</span></dd>
          </div>
          <div>
            <dt>Timeline</dt>
            <dd><span className="date">2024 – 2026</span></dd>
          </div>
          <div>
            <dt>Album filter</dt>
            <dd><CountedLabel variant="album" label="Study" count={12} /></dd>
          </div>
          <div>
            <dt>City index</dt>
            <dd><CountedLabel variant="city" label="Sample city" count={12} /></dd>
          </div>
          <div>
            <dt>Contact sheet</dt>
            <dd className="photo-meta"><span className="photo-sub">2026-12-17</span></dd>
          </div>
        </dl>
        <h3>Spacing</h3>
        <ul className={styles.spacing}>
          {[1, 2, 3, 4, 6, 8, 10].map((step) => (
            <li key={step}>
              <code>--space-{step}</code>
              <span style={{ width: `var(--space-${step})` }} aria-hidden="true" />
            </li>
          ))}
        </ul>
        <ContrastCheck />
      </section>
      <section className="section" aria-labelledby="mango-components">
        <p className="eyebrow">02 / Components</p>
        <h2 id="mango-components">Controls</h2>
        <h3>Segmented control</h3>
        <p className="muted">Use one selection per group. Each icon has the same width within its group.</p>
        <dl className={styles.typeSpecimens}>
          <div>
            <dt><code>theme</code></dt>
            <dd>Try the three theme options in the header. The accent follows the selected preference.</dd>
          </div>
          <div>
            <dt><code>surface</code></dt>
            <dd>Switch between Masonry and Contact Sheet in <a href="#mango-patterns">Photography</a>. The selected icon reverses the page colors.</dd>
          </div>
          <div>
            <dt><code>overlay</code></dt>
            <dd>Open an illustration and toggle Details or Photo. The controls stay dark in either theme.</dd>
          </div>
        </dl>
        <h3>Content tabs</h3>
        <p className="muted">Content Tabs is a local candidate. Arrow keys move focus; Enter or Space opens the panel.</p>
        <ContentTabs
          label="Example content panels"
          tabs={[
            {
              id: "overview", label: "Overview",
              content: <p>Use tabs only when each label controls a distinct panel of related content.</p>,
            },
            {
              id: "unavailable", label: "Unavailable", disabled: true,
              content: <p>This panel cannot be selected.</p>,
            },
            {
              id: "notes", label: "Keyboard notes",
              content: <p>Left and Right skip disabled tabs. Home and End go to the first and last usable tab.</p>,
            },
            {
              id: "usage", label: "Usage",
              content: <p>Gallery layout is a mode switch, and album buttons filter a collection. Neither should use tab roles.</p>,
            },
          ]}
        />
      </section>
      <PreviewGallery />
    </>
  );
}
