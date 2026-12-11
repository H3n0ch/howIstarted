import Link from "next/link";
import { Logo } from "./Logo";
import { site } from "../lib/site";

export function Footer() {
  const socials = [
    { label: "X", href: site.social.x },
    { label: "LinkedIn", href: site.social.linkedin },
    { label: "YouTube", href: site.social.youtube },
  ].filter((s) => s.href);

  return (
    <footer className="bg-purple-900 text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-3">
        <div>
          <Logo light />
          <p className="mt-3 text-sm text-white/70">{site.tagline}</p>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <span className="label mb-1 text-lime-500">Show</span>
          <Link href="/apply" className="hover:text-lime-500">Apply as a guest</Link>
          <Link href="/newsletter" className="hover:text-lime-500">Newsletter</Link>
          <Link href="/about" className="hover:text-lime-500">About</Link>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <span className="label mb-1 text-lime-500">Follow</span>
          {socials.map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="hover:text-lime-500">
              {s.label}
            </a>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-5 py-5 text-xs text-white/60">
          <span>© How I Started</span>
          <span className="flex gap-5">
            <Link href="/imprint" className="hover:text-white">Imprint</Link>
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
