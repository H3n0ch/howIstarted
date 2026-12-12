"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "./Logo";

/**
 * The hero's pale green (--color-board) by default. The homepage and the story articles get a white
 * header instead: next to a tinted sticky bar, the white reading area looked grey.
 * Decided by the route, not by CSS :has() on the page content: with cacheComponents, Next keeps the
 * previous page in the DOM (hidden via <Activity>), so a [data-home] marker would still match after
 * navigating away.
 * Routes with a dynamic param prerender without a pathname, so usePathname needs the Suspense boundary.
 * The fallback is white because the public ones are the story articles: no color flash there on load.
 */
export function Header() {
  return (
    <Suspense fallback={<HeaderBar isNeutral />}>
      <RouteHeader />
    </Suspense>
  );
}

function RouteHeader() {
  const pathname = usePathname();
  return <HeaderBar isNeutral={pathname === "/" || pathname.startsWith("/stories/")} />;
}

function HeaderBar({ isNeutral }: { isNeutral: boolean }) {
  return (
    <header
      className={`sticky top-0 z-20 border-b backdrop-blur ${
        isNeutral ? "border-line bg-paper/90" : "border-purple-900/10 bg-board/95"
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
