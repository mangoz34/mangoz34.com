import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import SketchViewer from "./SketchViewer";
import styles from "./versions.module.css";

export const metadata: Metadata = {
  title: "Site history",
  description: "Three sketches of mangoz34.com, from the old sidebar to the flight globe.",
};

function Sketch({ version }: { version: string }) {
  if (version === "sidebar") return (
    <div className={styles.old}>
      <div><Image src="/pikacat_cropped.png" width={64} height={64} alt="" />Jerry Chung<i /><i /></div>
      <div><small>About　 Resume　 Portfolio　 Photo</small><b>About Jerry</b><i /><i /><i /></div>
    </div>
  );
  if (version === "globe") return (
    <div className={styles.log}>
      <svg viewBox="0 0 180 180" fill="none" stroke="#91a6ad">
        <circle cx="90" cy="90" r="76" />
        <ellipse cx="90" cy="90" rx="38" ry="76" />
        <ellipse cx="90" cy="90" rx="76" ry="31" />
        <path d="M14 90H166M90 14V166" />
        <path d="M37 66Q94 8 139 78T70 143" stroke="#ffb454" strokeWidth="2" />
        {[ [37,66], [139,78], [70,143] ].map(([x,y]) => <circle key={x} cx={x} cy={y} r="4" fill="#ffb454" stroke="none" />)}
      </svg>
      <div><b>Flight log</b><i /><i /><i /><i /></div>
    </div>
  );
  return (
    <div className={styles.home}>
      <small>mangoz34.　　　　　　 Photography　 Coding　 About</small>
      <b>Hey, I’m Jerry.</b><i />
      <div><span>▣</span>Photography.</div>
    </div>
  );
}

const versions = [
  ["globe", "Dec 19, 2026", "Flight log", "38028c4", "Two flights can follow the same route. Each flight now has its own line, down to the flight number and aircraft.", "/journal/#flight-log", "Spin the globe"],
  ["home", "Dec 17, 2026", "A home for photos", "1ad9c3f", "Photography and coding got equal space on the homepage. The cover photo can change without a new build.", "/photography/", "Browse photos"],
  ["sidebar", "Aug 29, 2025", "The sidebar", "37e7726", "Everything opened in tabs next to a Pikachu avatar. The line under my name read “404 Not Found :Ｄ”.", "/about/", "About me today"],
];

export default function Versions() {
  return (
    <>
      <section className="hero page-hero">
        <h1>Site history.</h1>
        <p className="muted">Three sketches based on earlier versions of mangoz34.com.</p>
      </section>
      {versions.map(([version, date, title, commit, note, href, action]) => (
        <section key={version} className={`section ${styles.entry}`}>
          <SketchViewer title={title} date={date} description={note}>
            <Sketch version={version} />
          </SketchViewer>
          <div>
            <p className="date">{date} · {commit}</p>
            <h2>{title}</h2>
            <p className="muted">{note}</p>
            <Link href={href}>{action} ↗</Link>
          </div>
        </section>
      ))}
    </>
  );
}
