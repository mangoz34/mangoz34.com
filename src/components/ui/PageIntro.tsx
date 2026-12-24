import Reveal from "./Reveal";

interface PageIntroProps {
  eyebrow: string;
  title: string;
  lead?: string;
  description?: string;
}

export default function PageIntro({ eyebrow, title, lead, description }: PageIntroProps) {
  return (
    <Reveal immediate>
      <section className="hero page-hero">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
        {description && <p className="muted prose">{description}</p>}
      </section>
    </Reveal>
  );
}
