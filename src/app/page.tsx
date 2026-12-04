import Link from "next/link";
import { FiArrowUpRight, FiCamera, FiGithub, FiLinkedin, FiMail } from "react-icons/fi";
import Reveal from "../components/ui/Reveal";
import PhotoMap from "../components/photography/PhotoMap";

export default function Home() {
  return <>
    <Reveal immediate>
      <section className="hero personal-hero">
        <p className="eyebrow">My little corner of the internet</p>
        <h1>Hey, I&apos;m Jerry.</h1>
        <p className="lead">Building things, capturing moments.</p>
        <p className="muted">Writing code, taking photos, exploring the world.</p>
        <div className="social-links">
          <a href="https://github.com/mangoz34" target="_blank" rel="noopener noreferrer" aria-label="GitHub"><FiGithub size={20}/></a>
          <a href="https://www.linkedin.com/in/jchung34/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><FiLinkedin size={20}/></a>
          <a href="mailto:jerryh.chung@outlook.com" aria-label="Email"><FiMail size={20}/></a>
        </div>
      </section>
    </Reveal>
    <section className="editorial-interests" aria-label="Explore my interests">
      <Reveal immediate delay={220}>
        <Link href="/coding" className="editorial-interest">
          <div className="editorial-copy">
            <p className="eyebrow">01 / Creating</p>
            <h2>Coding.</h2>
            <p className="muted">Things I build and problems I solve.</p>
            <span className="editorial-cta">Explore my work <FiArrowUpRight aria-hidden="true"/></span>
          </div>
          <div className="editorial-visual editorial-code" aria-hidden="true">
            <pre><span className="syntax-keyword">while</span>{" (curious) {\n  learn();\n  build();\n  explore();\n}"}</pre>
          </div>
        </Link>
      </Reveal>
      <Reveal delay={400}>
        <Link href="/photography" className="editorial-interest editorial-reverse">
          <div className="editorial-copy">
            <p className="eyebrow">02 / Exploring</p>
            <h2>Photography.</h2>
            <p className="muted">The world through my lens.</p>
            <span className="editorial-cta">Explore my gallery <FiArrowUpRight aria-hidden="true"/></span>
          </div>
          <div className="editorial-visual editorial-photo" aria-hidden="true">
            <div className="viewfinder"><FiCamera size={42}/></div>
            <span className="photo-caption">A different perspective.</span>
          </div>
        </Link>
      </Reveal>
    </section>
    <Reveal delay={120}><PhotoMap /></Reveal>
    <Reveal delay={180}>
      <section className="section personal-note"><p className="muted">A space for the things I enjoy, both on and off the screen.</p><Link href="/about">A little more about me ↗</Link></section>
    </Reveal>
  </>;
}
