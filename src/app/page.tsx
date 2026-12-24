import SeattleTime from "../components/layout/SeattleTime";
import Link from "next/link";
import { FiArrowUpRight, FiGithub, FiLinkedin, FiMail } from "react-icons/fi";
import Reveal from "../components/ui/Reveal";
import HomePhotographyCover from "../components/photography/HomePhotographyCover";

export default function Home() {
  return <>
    <Reveal immediate>
      <section className="hero personal-hero">
        <h1>Hey, I&apos;m Jerry.</h1>
        <p className="lead">I write code and take photos.</p>
        <div className="social-links">
          <a href="https://github.com/mangoz34" target="_blank" rel="noopener noreferrer" aria-label="GitHub"><FiGithub size={20}/></a>
          <a href="https://www.linkedin.com/in/jchung34/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><FiLinkedin size={20}/></a>
          <a href="mailto:jerryh.chung@outlook.com" aria-label="Email"><FiMail size={20}/></a>
          <SeattleTime />
        </div>
      </section>
    </Reveal>
    <section className="editorial-interests" aria-label="Explore my interests">
      <Reveal immediate delay={220}>
        <Link href="/photography" className="editorial-interest editorial-reverse">
          <div className="editorial-copy">
            <p className="eyebrow">01</p>
            <h2>Photography.</h2>
            <span className="editorial-cta">Browse photos <FiArrowUpRight aria-hidden="true"/></span>
          </div>
          <HomePhotographyCover />
        </Link>
      </Reveal>
      <Reveal delay={400}>
        <Link href="/coding" className="editorial-interest">
          <div className="editorial-copy">
            <p className="eyebrow">02</p>
            <h2>Coding.</h2>
            <span className="editorial-cta">View projects <FiArrowUpRight aria-hidden="true"/></span>
          </div>
          <div className="editorial-visual editorial-code" aria-hidden="true">
            <pre><span className="date">{"// galleryLayout.ts"}</span>{"\n"}<span className="syntax-keyword">const</span>{" top = Math.min(...heights);\n"}<span className="syntax-keyword">const</span>{" column = heights.indexOf(top);"}</pre>
          </div>
        </Link>
      </Reveal>
    </section>
    <Reveal delay={180}>
      <section className="section personal-note"><Link href="/about">About me ↗</Link><span className="site-status">Site updates in progress</span></section>
    </Reveal>
  </>;
}
