"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";

/**
 * Lime on every page, the one bold surface of the site. The homepage gets a neutral header instead.
 * Decided by the route, not by CSS :has() on the page content: with cacheComponents, Next keeps the
 * previous page in the DOM (hidden via <Activity>), so a [data-home] marker would still match after
 * navigating away. usePathname is known during server rendering, so there is no flash on load.
 */
export function Header() {
  const isHome = usePathname() === "/";
  return (
    <header
      className={`sticky top-0 z-20 border-b backdrop-blur ${
        isHome ? "border-line bg-paper/90" : "border-purple-900/10 bg-lime-300/95"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
        <Link href="/" aria-label="How I Started, home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-5 text-sm font-medium">
          <Link href="/stories" className="hover:text-purple-600">
            Stories
          </Link>
          <Link href="/about" className="hidden hover:text-purple-600 sm:inline">
            About
          </Link>
          <Link href="/newsletter" className="hidden hover:text-purple-600 sm:inline">
            Newsletter
          </Link>
          <Link href="/apply" className="btn-primary px-5 py-2">
            Share your story
          </Link>
        </nav>
      </div>
    </header>
  );
}
