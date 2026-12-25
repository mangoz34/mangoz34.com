import SeattleTime from "../components/layout/SeattleTime";
import Link from "next/link";
import { FiArrowUpRight, FiGithub, FiLinkedin, FiMail } from "react-icons/fi";
import Reveal from "../components/ui/Reveal";
import JournalCover from "../components/globe/JournalCover";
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
        <div className="editorial-interest editorial-reverse">
          <Link href="/photography/" className="editorial-copy">
            <p className="eyebrow">01</p>
            <h2>Photography.</h2>
            <span className="editorial-cta">Browse photos <FiArrowUpRight aria-hidden="true"/></span>
          </Link>
          <HomePhotographyCover />
        </div>
      </Reveal>
      <Reveal delay={400}>
        <Link href="/journal/" className="editorial-interest">
          <div className="editorial-copy">
            <p className="eyebrow">02</p>
            <h2>Journal.</h2>
            <span className="editorial-cta">Open journal <FiArrowUpRight aria-hidden="true"/></span>
          </div>
          <JournalCover />
        </Link>
      </Reveal>
    </section>
    <Reveal delay={180}>
      <section className="section personal-note"><Link href="/about">About me ↗</Link><span className="site-status">Site updates in progress</span></section>
    </Reveal>
  </>;
}
