"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState } from "react";
import { Logo } from "./Logo";

const links = [
  { label: "Stories", href: "/stories" },
  { label: "Channels", href: "/channels" },
  { label: "About", href: "/about" },
  { label: "Newsletter", href: "/newsletter" },
];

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
        <nav aria-label="Main" className="flex items-center gap-3 text-sm font-medium md:gap-5">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hidden hover:text-purple-600 md:inline">
              {l.label}
            </Link>
          ))}
          <Link href="/apply" className="btn-primary px-4 py-2 max-[389px]:hidden md:px-5">
            Share your story
          </Link>
          <MobileMenu />
        </nav>
      </div>
    </header>
  );
}

/** The page links on small screens, where they don't fit next to the logo. */
function MobileMenu() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    }
    function onPointerDown(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <div ref={root} className="md:hidden">
      <button
        ref={button}
        type="button"
        aria-label="Menu"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="-mr-2 grid h-11 w-11 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-purple-600"
      >
        <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d={open ? "M5 5l10 10M15 5L5 15" : "M3 6h14M3 10h14M3 14h14"} />
        </svg>
      </button>
      <ul id={id} hidden={!open} className="absolute inset-x-0 top-full border-b border-line bg-paper px-5 py-2 shadow-[0_16px_32px_-16px_rgb(46_8_96/0.25)]">
        {[...links, { label: "Share your story", href: "/apply" }].map((l) => (
          <li key={l.href}>
            <Link href={l.href} onClick={() => setOpen(false)} className="block py-3 text-base font-semibold hover:text-purple-600">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
