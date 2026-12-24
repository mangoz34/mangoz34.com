import type { Metadata } from "next";
import Link from "next/link";
import { FiArrowUpRight, FiCpu, FiMusic, FiLayers, FiGlobe, FiCode, FiServer, FiCloud, FiGithub } from "react-icons/fi";
import GalleryDemo from "./GalleryDemo";
import PageIntro from "../../components/ui/PageIntro";
import Reveal from "../../components/ui/Reveal";
import { experience, projects, technicalInterests, toolGroups } from "../../data/portfolio";

const projectIcons = { cpu: FiCpu, music: FiMusic, layers: FiLayers, globe: FiGlobe };
const interestIcons = [FiServer, FiCloud, FiCpu, FiLayers];

export const metadata: Metadata = {
  title: "Coding",
  description: "Selected projects and engineering experience.",
};

export default function Coding() {
  return (
    <>
      <PageIntro
        eyebrow="02"
        title="Coding."
      />

      <Reveal immediate delay={220}>
        <section className="section">
          <div className="section-head">
            <h2>Selected Projects</h2>
            <span className="date">
              {String(projects.length).padStart(2, "0")} items
            </span>
          </div>

          <div className="editorial-list coding-projects">
            {projects.map((project) => {
              const Icon = project.icon ? projectIcons[project.icon] : FiCode;
              const content = (
                <>
                  <span className="coding-project-icon" aria-hidden="true"><Icon size={23} /></span>
                  <div className="editorial-row-body">
                    <h3>
                      {project.title}
                      {project.href && !project.map && (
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

              if (project.map) {
                return (
                  <article key={project.title} className="editorial-row">
                    {content}
                    <div className="links project-links">
                      <Link href={project.map}>Try the photo map ↗</Link>
                      <a href={project.href}>GitHub ↗</a>
                    </div>
                  </article>
                );
              }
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

      <GalleryDemo />

      <Reveal delay={400}>
        <section className="section">
          <div className="section-head">
            <h2>Experience</h2>
          </div>
          {experience.map((item) => (
            <div className="entry coding-experience" key={item.company}>
              <div>
                <h3>{item.company}</h3>
                <p className="muted">{item.role}</p>
              </div>
              <span className="date">{item.date}</span>
            </div>
          ))}
        </section>
      </Reveal>

      <Reveal delay={160}>
        <section className="section" aria-labelledby="technical-interests">
          <h2 id="technical-interests">Technical Interests</h2>
          <div className="coding-interests">
            {technicalInterests.map((interest, index) => {
              const Icon = interestIcons[index] ?? FiCode;
              return (
                <article className="coding-interest" key={interest.title}>
                  <Icon size={22} aria-hidden="true" />
                  <div>
                    <h3>{interest.title}</h3>
                    <p className="muted">{interest.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </Reveal>

      <Reveal delay={160}>
        <section className="section" aria-labelledby="coding-tools">
          <h2 id="coding-tools">Tools I Work With</h2>
          <div className="coding-tools">
            {toolGroups.map((group) => (
              <div className="coding-tool-group" key={group.title}>
                <h3>{group.title}</h3>
                <ul aria-label={group.title}>
                  {group.tools.map((tool) => <li key={tool}>{tool}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <div className="coding-links">
            <a href="https://github.com/mangoz34" target="_blank" rel="noopener noreferrer"><FiGithub size={18} aria-hidden="true" /> More on GitHub <FiArrowUpRight size={15} aria-hidden="true" /></a>
            <Link href="/about">More about me <FiArrowUpRight size={15} aria-hidden="true" /></Link>
          </div>
        </section>
      </Reveal>

      <Reveal delay={160}>
        <section className="section personal-note">
          <Link href="/photography">Explore photography ↗</Link>
        </section>
      </Reveal>
    </>
  );
}
