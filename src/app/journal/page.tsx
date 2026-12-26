import type { Metadata } from "next";
import Link from "next/link";
import FlightLog from "../../components/globe/FlightLog";
import Reveal from "../../components/ui/Reveal";
import ShowList from "./ShowList";
import TripTimeline from "./TripTimeline";

const idolPhotography = "https://www.instagram.com/jcphotographh/";

export const metadata: Metadata = {
  title: "Journal",
  description: "Jerry Chung’s flight log, concert photos and side projects.",
};

export default function Journal() {
  return (
    <>
      <Reveal immediate>
        <section className="hero page-hero journal-intro">
          <p className="eyebrow">02</p>
          <h1>Journal.</h1>
          <nav className="about-links" aria-label="Journal sections">
            <a href="#flight-log">Flight log ↓</a>
            <a href="#oshikatsu" lang="ja">推し活 ↓</a>
            <Link href="/projects/">Projects →</Link>
          </nav>
        </section>
      </Reveal>

      <section id="flight-log" className="section" aria-label="Flight log">
        <FlightLog />
      </section>

      <TripTimeline />

      <section id="oshikatsu" className="section about-row oshikatsu" aria-labelledby="oshi-title">
        <div>
          <h2 id="oshi-title" lang="ja" tabIndex={-1}>推し活</h2>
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
          <ShowList />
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

      <section className="section personal-note">
        <Link href="/versions/">Site history ↗</Link>
        <Link href="/about/">About me ↗</Link>
      </section>
    </>
  );
}
