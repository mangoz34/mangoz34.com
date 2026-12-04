export interface SocialLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface NavItem {
  label: string;
  href: string;
}

export const siteConfig = {
  brand: "mangoz34",
  owner: "Jerry Chung",
  url: "https://mangoz34.com",
  email: "jerryh.chung@outlook.com",
  tagline: "Building things, capturing moments.",
  description: "A personal space for coding, photography, and curiosity.",
} as const;

export const navItems: NavItem[] = [
  { label: "mangoz34.", href: "/" },
  { label: "Coding", href: "/coding" },
  { label: "Photography", href: "/photography" },
  { label: "About", href: "/about" },
];

export const socialLinks: SocialLink[] = [
  { label: "GitHub", href: "https://github.com/mangoz34", external: true },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/jchung34/", external: true },
  { label: "Email", href: `mailto:${siteConfig.email}`, external: false },
];
