"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "../../data/site";

export default function NavLinks() {
  const path = usePathname();
  const pathname = /^\/(projects|oshikatsu)(\/|$)/.test(path) ? "/journal" : path;

  return (
    <>
      {navItems.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </>
  );
}
