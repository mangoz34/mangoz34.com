import type { Metadata } from "next";
import { FiCamera } from "react-icons/fi";
export const metadata: Metadata = { title: "Photography", description: "The world through my lens." };
export default function Photography() {
  return <>
    <section className="hero"><p className="eyebrow">Through my lens</p><h1>Photography.</h1><p className="lead">Finding beauty in the everyday.</p><p className="muted">Places, moments, and details worth remembering.</p></section>
    <section className="section"><h2>Gallery</h2><div className="gallery-empty"><FiCamera size={32} aria-hidden="true"/><p>Photographs coming soon.</p></div></section>
  </>;
}
