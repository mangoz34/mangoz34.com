import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Reveal from "../../components/ui/Reveal";
import { education } from "../../data/portfolio";
import { siteConfig, socialLinks } from "../../data/site";

export const metadata: Metadata = {
  title: "About",
  description: "Background, interests, education, and how to get in touch.",
};

export default function About() {
  return (
    <>
      <Reveal immediate>
        <section className="hero page-hero about-hero">
          <div className="about-hero-copy">
            <p className="eyebrow">A little about me</p>
            <h1>About.</h1>
            <p className="lead">More than what I do.</p>
            <p className="prose">
              I have a background in computer science and electrical engineering,
              with academic experiences in Taiwan, Japan, and the United States.
              Outside of writing code, I spend time walking with a camera and
              paying attention to everyday light and places.
            </p>
          </div>
          <div className="about-portrait">
            <Image
              src="/images/profile/profile.jpg"
              alt={`Portrait of ${siteConfig.owner}`}
              width={799}
              height={800}
              priority
              sizes="(max-width: 650px) 220px, 280px"
              className="about-portrait-image"
            />
          </div>
        </section>
      </Reveal>

      <Reveal delay={120}>
        <section className="section">
          <p className="eyebrow">A few chapters</p>
          <h2>Places along the way.</h2>
          <ol className="about-journey">
            <li><span className="date">01 / Taiwan</span><h3>Taoyuan</h3><p className="muted">Computer science at National Central University.</p></li>
            <li><span className="date">02 / Japan · 2023</span><h3>Tokyo</h3><p className="muted">An exchange semester at Shibaura Institute of Technology.</p></li>
            <li><span className="date">03 / United States</span><h3>Seattle</h3><p className="muted">Graduate studies at the University of Washington.</p></li>
          </ol>
        </section>
      </Reveal>
      <Reveal delay={120}>
        <section className="section">
          <h2>Away from the keyboard.</h2>
          <div className="about-interests">
            <Link href="/photography"><span className="eyebrow">01 / Observing</span><h3>Photography ↗</h3><p className="muted">Light, composition, and everyday moments.</p></Link>
            <Link href="/#photo-map-heading"><span className="eyebrow">02 / Exploring</span><h3>Travel ↗</h3><p className="muted">New places and different perspectives.</p></Link>
          </div>
        </section>
      </Reveal>
      <Reveal immediate delay={220}>
        <section className="section">
          <div className="section-head">
            <h2>Education</h2>
          </div>
          {education.map((item) => (
            <div className="entry" key={item.school}>
              <div>
                <h3>{item.school}</h3>
                <p className="muted">{item.program}</p>
              </div>
            </div>
          ))}
        </section>
      </Reveal>

      <Reveal delay={400}>
        <section className="section">
          <div className="section-head">
            <h2>Elsewhere &amp; Contact</h2>
          </div>
          <div className="about-contact">
            <p className="muted prose">
              Feel free to reach out if you want to chat about engineering,
              photography, or anything interesting.
            </p>
            <div className="about-links">
              <a href={`mailto:${siteConfig.email}`}>{siteConfig.email} ↗</a>
              {socialLinks
                .filter((link) => link.external)
                .map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {link.label} ↗
                  </a>
                ))}
              <a href="/resume.pdf" target="_blank" rel="noopener noreferrer">
                Résumé (PDF) ↗
              </a>
            </div>
          </div>
        </section>
      </Reveal>

      <Reveal delay={540}>
        <section className="section personal-note">
          <p className="muted">Back to what I spend my time on.</p>
          <div className="links">
            <Link href="/coding">Coding ↗</Link>
            <Link href="/photography">Photography ↗</Link>
          </div>
        </section>
      </Reveal>
    </>
  );
}
