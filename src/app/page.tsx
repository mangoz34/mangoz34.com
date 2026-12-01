import Link from "next/link";
import { FiArrowUpRight, FiCamera, FiGithub, FiLinkedin, FiMail } from "react-icons/fi";

export default function Home() {
  return <>
    <section className="hero personal-hero">
      <p className="eyebrow">My little corner of the internet</p>
      <h1>Hey, I&apos;m Jerry.</h1>
      <p className="lead">Building things, capturing moments.</p>
      <p className="muted">I enjoy writing code, taking photographs, and exploring the world around me.</p>
      <div className="social-links">
        <a href="https://github.com/mangoz34" aria-label="GitHub"><FiGithub size={20}/></a>
        <a href="https://www.linkedin.com/in/jchung34/" aria-label="LinkedIn"><FiLinkedin size={20}/></a>
        <a href="mailto:jerryh.chung@outlook.com" aria-label="Email"><FiMail size={20}/></a>
      </div>
    </section>
    <section className="interest-grid" aria-label="Explore my interests">
      <Link href="/coding" className="interest-card">
        <div className="interest-visual code-visual" aria-hidden="true">
          <span className="visual-caption">~/curiosity</span>
          <pre><span className="syntax-keyword">while</span>{" (curious) {\n  learn();\n  build();\n  explore();\n}"}</pre>
        </div>
        <div className="interest-copy"><h2>Coding <FiArrowUpRight aria-hidden="true"/></h2><p>Things I build and problems I solve.</p></div>
      </Link>
      <Link href="/photography" className="interest-card">
        <div className="interest-visual photo-visual" aria-hidden="true">
          <span className="visual-caption">Through my lens</span>
          <div className="viewfinder"><FiCamera size={42}/></div>
          <span className="photo-caption">A different perspective.</span>
        </div>
        <div className="interest-copy"><h2>Photography <FiArrowUpRight aria-hidden="true"/></h2><p>The world through my lens.</p></div>
      </Link>
    </section>
    <section className="section personal-note"><p className="muted">A space for the things I enjoy, both on and off the screen.</p><Link href="/about">A little more about me ↗</Link></section>
  </>;
}
