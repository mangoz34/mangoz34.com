import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Reveal from "../../components/ui/Reveal";
import { education } from "../../data/portfolio";
import { siteConfig, socialLinks } from "../../data/site";

export const metadata: Metadata = {
  title: "About",
  description: "Jerry Chung on taking photos, building this site, and studying in Taiwan, Japan, and the US.",
};

export default function About() {
  return (
    <>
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
              I like taking my camera out for a walk. If you want to see
              what caught my eye in Japan, start with Kamakura.
            </p>
            <p>
              I built a <Link href="/photography#photo-map">photo map</Link> for
              this site so you can browse those walks by city. You can jump
              from Kamakura to Tokyo in a click.
            </p>
            <p>
              My <Link href="/coding">other projects</Link> are a little harder
              to explain in one sentence. Except the Discord music bot.
              That one plays music.
            </p>
          </div>
        </section>
      </Reveal>

      <section className="section about-row">
        <h2>School</h2>
        <div>
          <p>I studied computer science in Taiwan and electrical and computer engineering in the US. I also spent time studying in Japan.</p>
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
