import Link from "next/link";
import { Logo } from "./Logo";

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-purple-900/10 bg-lime-50/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
        <Link href="/" aria-label="How I Started, home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-5 text-sm font-medium">
          <Link href="/about" className="hidden hover:text-purple-600 sm:inline">
            About
          </Link>
          <Link href="/newsletter" className="hidden hover:text-purple-600 sm:inline">
            Newsletter
          </Link>
          <Link href="/apply" className="btn-primary px-5 py-2">
            Got a story?
          </Link>
        </nav>
      </div>
    </header>
  );
}
