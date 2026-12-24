import type { Metadata } from "next";
import Link from "next/link";
import LiveArchive from "../about/LiveArchive";
import OshikatsuGallery from "../../components/oshikatsu/OshikatsuGallery";
import Reveal from "../../components/ui/Reveal";
import { shows } from "../../data/shows";

const idolPhotography = "https://www.instagram.com/jcphotographh/";

export const metadata: Metadata = {
  title: "推し活",
  description: "Concert and live photography by Jerry Chung.",
};

export default function Oshikatsu() {
  return (
    <>
      <Reveal immediate>
        <section className="hero page-hero">
          <p className="eyebrow">
            <Link href="/about/#oshikatsu">← About</Link>
          </p>
          <h1 lang="ja">推し活</h1>
          <p className="lead">My concert photos.</p>
          <div className="about-links">
            <a
              href={idolPhotography}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="@jcphotographh on Instagram (opens in a new tab)"
            >
              @jcphotographh <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>
      </Reveal>

      <Reveal immediate delay={220}>
        <section className="section" aria-label="Concert photograph gallery">
          <OshikatsuGallery />
        </section>
      </Reveal>

      {shows.length > 0 && (
        <section className="section about-row oshikatsu" aria-label="Live archive">
          <h2>Shows</h2>
          <div className="oshi-preview">
            <LiveArchive />
          </div>
        </section>
      )}
    </>
  );
}
