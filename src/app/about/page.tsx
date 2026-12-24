import LiveArchive from "./LiveArchive";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import FlightLog from "../../components/globe/FlightLog";
import Reveal from "../../components/ui/Reveal";
import { education } from "../../data/portfolio";
import { siteConfig, socialLinks } from "../../data/site";

const idolPhotography = "https://www.instagram.com/jcphotographh/";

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

      <section id="flight-log" className="section" aria-label="Flight log">
        <FlightLog />
      </section>

      <section id="oshikatsu" className="section about-row oshikatsu" aria-labelledby="oshi-title">
        <div>
          <h2 id="oshi-title" lang="ja">推し活</h2>
          <p className="muted">My concert photos</p>
          <div className="about-links">
            <Link href="/oshikatsu/">Gallery →</Link>
            <a
              href={idolPhotography}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="@jcphotographh on Instagram (opens in a new tab)"
            >
              @jcphotographh <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
        <div className="oshi-preview">
          <LiveArchive />
          <iframe
            title="Idol photography by @jcphotographh on Instagram"
            src={`${idolPhotography}embed/`}
            loading="lazy"
            referrerPolicy="no-referrer"
            width="540"
            height="586"
          />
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
