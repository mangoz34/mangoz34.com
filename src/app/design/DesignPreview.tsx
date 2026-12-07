"use client";

import { useState } from "react";
import { FiColumns, FiGrid, FiArrowUpRight } from "react-icons/fi";
import SegmentedControl from "../../components/ui/SegmentedControl";
import Reveal from "../../components/ui/Reveal";

const colors = [
  ["Background", "--bg"], ["Surface", "--surface"], ["Text", "--fg"],
  ["Muted", "--muted"], ["Border", "--line"], ["Accent", "--accent"],
] as const;

export default function DesignPreview() {
  const [view, setView] = useState<"masonry" | "contact">("masonry");
  const [replay, setReplay] = useState(0);
  return <>
    <section className="hero page-hero">
      <p className="eyebrow">Development / Mango UI</p>
      <h1>Design system.</h1>
      <p className="lead">Foundations, components, and patterns.</p>
      <p className="muted">Use the site theme control to preview the same tokens in light, dark, and system modes.</p>
    </section>
    <section className="section">
      <h2>Color tokens</h2>
      <div className="design-swatches">
        {colors.map(([name, token]) => <figure key={token}>
          <div className="design-swatch" style={{ backgroundColor: `var(${token})` }} />
          <figcaption>{name}<br/><code className="date">{token}</code></figcaption>
        </figure>)}
      </div>
    </section>
    <section className="section">
      <h2>Typography</h2>
      <p className="eyebrow">Editorial / eyebrow</p>
      <div className="design-heading">Heading one.</div>
      <h2>Section heading</h2>
      <h3>Project title</h3>
      <p className="lead">Building things, capturing moments.</p>
      <p>Body text — a quiet space for curiosity.</p>
      <p className="muted">Secondary text and supporting information.</p>
    </section>
    <section className="section">
      <h2>Spacing</h2>
      <div className="design-spacing">
        {[1,2,3,4,6,8,10,12,16].map(n => <div key={n}><div style={{width:`var(--space-${n})`,height:`var(--space-${n})`}}/><span className="date">{n * 4}px</span></div>)}
      </div>
    </section>
    <section className="section">
      <h2>Components</h2>
      <h3>Segmented control</h3>
      <SegmentedControl<"masonry" | "contact"> label="Preview layout" value={view} onChange={setView} options={[
        {value:"masonry",label:"Masonry",icon:<FiColumns aria-hidden="true"/>},
        {value:"contact",label:"Contact sheet",icon:<FiGrid aria-hidden="true"/>},
      ]}/>
      <p className="date" aria-live="polite">Selected: {view}</p>
      <h3>Text link</h3>
      <a className="editorial-cta" href="#preview-motion">Explore motion <FiArrowUpRight aria-hidden="true"/></a>
    </section>
    <section className="section" id="preview-motion">
      <h2>Motion</h2>
      <button type="button" className="design-replay" onClick={() => setReplay(n => n + 1)}>Replay reveal</button>
      <Reveal key={replay} immediate><p className="lead">A subtle entrance, not a distraction.</p></Reveal>
      <p className="muted">Respects the operating system's reduced-motion preference.</p>
    </section>
  </>;
}
