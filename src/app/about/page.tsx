import LegacyJournalLinks from "./LegacyJournalLinks";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Reveal from "../../components/ui/Reveal";
import { education, experience } from "../../data/portfolio";
import { siteConfig, socialLinks } from "../../data/site";

export const metadata: Metadata = {
  title: "About",
  description: "Jerry Chung in Seattle. Work, education and contact details.",
};

export default function About() {
  return (
    <>
      <LegacyJournalLinks />
      <Reveal immediate>
        <section className="about-hero">
          <figure className="about-portrait">
            <Image
              src="/images/profile/profile.jpg"
              alt={`${siteConfig.owner} in a knit hat and scarf in the snow`}
              width={799}
              height={800}
              priority
              sizes="(max-width: 650px) 140px, (max-width: 1000px) 28vw, 280px"
            />
            <figcaption>Some assembly required to go outside.</figcaption>
          </figure>
          <div className="about-intro">
            <h1>I’m {siteConfig.owner}<span>.</span></h1>
            <p>
              I live in Seattle. I like traveling, hiking, and taking my camera
              out for a walk.
            </p>
            <p>
              I put my photos on a <Link href="/photography/#photo-map">map</Link>{" "}
              so you can browse by city.
            </p>
          </div>
        </section>
      </Reveal>

      <section className="section about-row">
        <h2>Experience</h2>
        <div>
          <ul>
            {experience.map(({ company, role, date }) => (
              <li key={company}>
                <strong>{company}</strong>
                <span className="muted">{role} · {date}</span>
              </li>
            ))}
          </ul>
          <div className="about-links"><Link href="/projects/">Projects →</Link></div>
        </div>
      </section>

      <section className="section about-row">
        <h2>School</h2>
        <div>
          <p>I studied in Taiwan, Japan, and the US.</p>
          <ul>
            {education.map(({ school, program }) => (
              <li key={school}>
                <strong>{school}</strong>
                <span className="muted">{program}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section about-row">
        <h2>Say hi</h2>
        <div>
          <p>Where would you go for a photo walk in your city?</p>
          <div className="about-links">
            <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>
            {socialLinks.filter((link) => link.external).map((link) => (
              <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer">
                {link.label} ↗
              </a>
            ))}
            <a href="/resume.pdf" target="_blank" rel="noopener noreferrer">
              Résumé (PDF) ↗
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
