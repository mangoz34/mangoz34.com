import type { Metadata } from "next";
import Link from "next/link";
import { FiArrowUpRight } from "react-icons/fi";
import Reveal from "../../components/ui/Reveal";
import { experience, projects } from "../../data/portfolio";

export const metadata: Metadata = {
  title: "Coding",
  description: "Selected projects and engineering experience.",
};

export default function Coding() {
  return (
    <>
      <Reveal immediate>
        <section className="hero page-hero">
          <p className="eyebrow">01 / Creating</p>
          <h1>Coding.</h1>
          <p className="lead">Exploring technology, one project at a time.</p>
          <p className="muted prose">
            Systems, performance, and small tools built out of curiosity.
          </p>
        </section>
      </Reveal>

      <Reveal delay={120}>
        <section className="section">
          <div className="section-head">
            <h2>Selected Projects</h2>
            <span className="date">
              {String(projects.length).padStart(2, "0")} items
            </span>
          </div>

          <div className="editorial-list">
            {projects.map((project, index) => {
              const content = (
                <>
                  <span className="editorial-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="editorial-row-body">
                    <h3>
                      {project.title}
                      {project.href && (
                        <FiArrowUpRight
                          className="inline-arrow"
                          size={16}
                          aria-hidden="true"
                        />
                      )}
                    </h3>
                    <p className="muted">{project.description}</p>
                  </div>
                  <span className="tags">{project.tags.join(" / ")}</span>
                </>
              );

              if (project.href) {
                return (
                  <a
                    key={project.title}
                    href={project.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="editorial-row editorial-row-link"
                  >
                    {content}
                  </a>
                );
              }

              return (
                <article key={project.title} className="editorial-row">
                  {content}
                </article>
              );
            })}
          </div>
        </section>
      </Reveal>

      <Reveal delay={220}>
        <section className="section">
          <div className="section-head">
            <h2>Experience</h2>
          </div>
          {experience.map((item) => (
            <div className="entry" key={item.company}>
              <div>
                <h3>{item.company}</h3>
                <p className="muted">{item.role}</p>
              </div>
              <span className="date">{item.date}</span>
            </div>
          ))}
        </section>
      </Reveal>

      <Reveal delay={120}>
        <section className="section personal-note">
          <p className="muted">Step away from the keyboard for a moment.</p>
          <Link href="/photography">Explore photography ↗</Link>
        </section>
      </Reveal>
    </>
  );
}
