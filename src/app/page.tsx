import Link from "next/link";
import { experience, projects } from "../data/portfolio";
export default function Home() {
  return <>
    <section className="hero"><p className="eyebrow">Software engineering · Personal website</p><h1>Hey, I&apos;m Jerry.</h1><p className="lead">Building systems. Exploring the world.</p><p className="muted">I enjoy building reliable software, learning how things work, and exploring new places.</p><Link className="cta" href="/work">View my work ↗</Link></section>
    <section className="section"><div className="section-head"><h2>Experience</h2><Link href="/work">View all ↗</Link></div>{experience.map(e=><div className="entry" key={e.company}><div><h3>{e.company}</h3><p className="muted">{e.role}</p></div><span className="date">{e.date}</span></div>)}</section>
    <section className="section"><h2>Selected projects</h2><div className="projects">{projects.map(p=><article className="project" key={p.title}><h3>{p.title}</h3><p>{p.description}</p><span className="tags">{p.tags}</span></article>)}</div></section>
    <section className="section"><h2>Beyond the screen</h2><p className="muted">I enjoy travel, photography, and discovering new perspectives.</p><Link href="/about">More about me ↗</Link></section>
  </>;
}
