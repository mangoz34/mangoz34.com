import Image from "next/image";
import Link from "next/link";
import Reveal from "../components/ui/Reveal";

export default function NotFound() {
  return (
    <Reveal immediate>
      <section className="not-found">
        <div className="not-found-copy">
          <p className="eyebrow">404 / Not found</p>
          <h1>Lost along the way.</h1>
          <p className="muted prose">
            The page you&apos;re looking for doesn&apos;t exist or has moved.
          </p>
          <div className="not-found-actions">
            <Link href="/" className="cta">
              Back to home
            </Link>
          </div>
        </div>
        <div className="not-found-visual">
          <Image
            src="/404cat.jpeg"
            alt="A slightly confused cat indicating this page could not be found"
            width={640}
            height={640}
            sizes="(max-width: 650px) 100vw, 360px"
            className="not-found-image"
          />
        </div>
      </section>
    </Reveal>
  );
}
