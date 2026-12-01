"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { Icon } from "./icons";
import { HeaderSearch } from "./header-search";

export function SiteNavigation() {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const links = [
    { href: "/search", label: "Coloring pages" },
    { href: "/#upload", label: "Upload photo" },
    { href: "/account", label: "My account" },
  ];
  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (menu.current && event.target instanceof Node && !menu.current.contains(event.target)) {
        menu.current.open = false;
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);
  return (
    <>
      {pathname === "/" && (
        <Suspense
          fallback={<div className="header-search-form search-loading" aria-hidden="true" />}
        >
          <HeaderSearch />
        </Suspense>
      )}
      <nav className="desktop-nav" aria-label="Main navigation">
        {links.map(({ href, label }) => (
          <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
            {label}
          </Link>
        ))}
      </nav>
      {pathname !== "/" && (
        <Link href="/search" className="header-search" aria-label="Search coloring pages">
          <Icon name="search" />
        </Link>
      )}
      <details
        className="mobile-menu"
        ref={menu}
        onKeyDown={(event) => {
          if (event.key === "Escape" && menu.current?.open) {
            menu.current.open = false;
            menu.current.querySelector("summary")?.focus();
          }
        }}
      >
        <summary>Menu</summary>
        <nav
          aria-label="Mobile navigation"
          onClick={() => {
            if (menu.current) menu.current.open = false;
          }}
        >
          {[...links, { href: "/for-parents", label: "For parents" }].map(({ href, label }) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </nav>
      </details>
    </>
  );
}
