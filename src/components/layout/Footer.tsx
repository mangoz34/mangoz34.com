import Link from "next/link";
import { siteConfig, socialLinks } from "../../data/site";

export default function Footer() {
  return (
    <footer className="shell footer">
      <span>
        © {new Date().getFullYear()} {siteConfig.owner}
      </span>
      <div className="links">
        <Link href="/versions/">Site history</Link>
        {socialLinks.map((link) => (
          <a
            key={link.label}
            href={link.href}
            {...(link.external
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
          >
            {link.label}
          </a>
        ))}
      </div>
    </footer>
  );
}
