import { siteConfig, socialLinks } from "../../data/site";

export default function Footer() {
  return (
    <footer className="shell footer">
      <span>
        © {new Date().getFullYear()} {siteConfig.owner}
      </span>
      <div className="links">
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
