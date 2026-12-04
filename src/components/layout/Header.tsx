import Link from "next/link";
import { siteConfig } from "../../data/site";
import NavLinks from "./NavLinks";
import ThemeToggle from "./ThemeToggle";

export default function Header() {
  return (
    <header className="shell header">
      <Link className="brand" href="/">
        {siteConfig.brand}
        <span>.</span>
      </Link>
      <nav aria-label="Main navigation">
        <NavLinks />
        <ThemeToggle />
      </nav>
    </header>
  );
}
