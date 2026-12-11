"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";

export function Header() {
  // The stories overview and every story page get a lime header; everything else stays white.
  const isStoryPage = /^\/stories(\/|$)/.test(usePathname() ?? "");
  return (
    <header
      className={`sticky top-0 z-20 border-b border-purple-900/10 backdrop-blur ${
        isStoryPage ? "bg-lime-300/95" : "bg-white/90"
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
