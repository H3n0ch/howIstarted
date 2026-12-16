"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { site } from "../lib/site";
import { Logo } from "./Logo";

const links = [
  { label: "Stories", href: "/stories" },
  { label: "Channels", href: "/channels" },
  { label: "About", href: "/about" },
  { label: "Newsletter", href: "/newsletter" },
];

/**
 * The hero's pale green (--color-board) by default, so on the homepage it blends into the hero. The story
 * articles get a white header instead: next to a tinted sticky bar, the white reading area looked grey.
 * Decided by the route, not by CSS :has() on the page content: with cacheComponents, Next keeps the
 * previous page in the DOM (hidden via <Activity>), so a [data-home] marker would still match after
 * navigating away.
 * Routes with a dynamic param prerender without a pathname, so usePathname needs the Suspense boundary.
 * The fallback is white because the public ones are the story articles: no color flash there on load.
 */
export function Header({ storyNames }: { storyNames: Record<string, string> }) {
  return (
    <Suspense fallback={<HeaderBar isNeutral />}>
      <RouteHeader storyNames={storyNames} />
    </Suspense>
  );
}

function RouteHeader({ storyNames }: { storyNames: Record<string, string> }) {
  const pathname = usePathname();
  const isStory = pathname.startsWith("/stories/");
  return <HeaderBar isNeutral={isStory} isHome={pathname === "/"} story={isStory ? storyNames[pathname.slice("/stories/".length)] : undefined} />;
}

function subscribeToScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

/** Where the reader is, beside the logo: Pinned › Stories › product. Smaller screens have "← All stories" in the article. */
function Breadcrumbs({ story }: { story: string }) {
  const arrow = (
    <svg viewBox="0 0 20 20" className="size-4 shrink-0 text-neutral-400" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7.5 5l5 5-5 5" />
    </svg>
  );
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 lg:block">
      <ol className="flex items-center gap-2 text-[14px] leading-[20px] font-medium">
        <li className="flex items-center gap-2">
          {arrow}
          <Link href="/stories" className="text-purple-600 hover:underline">Stories</Link>
        </li>
        <li className="flex min-w-0 items-center gap-2">
          {arrow}
          <span aria-current="page" className="truncate text-neutral-950">{story}</span>
        </li>
      </ol>
    </nav>
  );
}

/**
 * Where the side navigation is (lg and up, every page but the home page), the bar runs across the full width with a
 * line below it: the logo stands at the left edge, right above the navigation.
 */
function HeaderBar({ isNeutral, isHome = false, story }: { isNeutral: boolean; isHome?: boolean; story?: string }) {
  // The line below the header only shows once the page is scrolled.
  const isScrolled = useSyncExternalStore(subscribeToScroll, () => window.scrollY > 0, () => false);

  return (
    <header
      className={`sticky top-0 z-20 border-b backdrop-blur transition-[border-color] duration-200 ${isNeutral ? "bg-paper/90" : "bg-board/95"} ${
        isScrolled ? (isNeutral ? "border-line" : "border-purple-900/10") : "border-transparent"
      } ${isHome ? "" : "lg:border-line"}`}
    >
      <div
        className={`mx-auto flex max-w-6xl items-center justify-between px-5 py-3 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] ${isHome ? "" : "lg:max-w-none"}`}
      >
        <div className="flex min-w-0 items-center gap-3 md:pr-4">
          <Link href="/" aria-label={`${site.name}, home`} className="shrink-0">
            <Logo />
          </Link>
          {story && <Breadcrumbs story={story} />}
        </div>
        {/* `contents`: one landmark for screen readers, two grid cells (links in the middle, button on the right) */}
        <nav aria-label="Main" className="contents text-sm font-medium">
          {/* Not beside a story: the breadcrumbs and the side navigation lead on from there. Below lg there is neither, so the links stay. */}
          <div className={`hidden items-center gap-6 text-base font-extrabold tracking-tight text-purple-600 md:flex ${isNeutral ? "lg:hidden" : ""}`}>
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="hover:text-purple-900">
                {l.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-3 justify-self-end md:col-start-3">
            <Link href="/share-your-story" className="btn-primary px-4 py-2 max-[389px]:hidden md:px-5">
              Share your story
            </Link>
            <MobileMenu />
          </div>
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
        {[...links, { label: "Share your story", href: "/share-your-story" }].map((l) => (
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
