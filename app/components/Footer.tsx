import { Suspense } from "react";
import Link from "next/link";
import { ChannelLogo } from "./ChannelLogo";
import { FooterCta } from "./FooterCta";
import { Logo } from "./Logo";
import { site } from "../lib/site";

const pages = [
  { label: "Stories", href: "/stories" },
  { label: "Find your channel", href: "/channels" },
  { label: "Newsletter", href: "/newsletter" },
  { label: "About", href: "/about" },
  { label: "Get Pinned", href: "/share-your-story" },
];

const legal = [
  { label: "Imprint", href: "/imprint" },
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
];

const focus = "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-500";

export function Footer() {
  const socials = [
    { label: "X", href: site.social.x },
    { label: "LinkedIn", href: site.social.linkedin },
    { label: "YouTube", href: site.social.youtube },
  ].filter((s) => s.href);

  return (
    <footer className="bg-purple-900 text-white">
      <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-12 px-5 py-14 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.8fr_1.6fr]">
        <div>
          <Link href="/" aria-label={`${site.name}, home`} className={`inline-block ${focus}`}>
            <Logo light />
          </Link>
          <p className="mt-3 text-sm text-white/75">{site.name}. Stay relentless.</p>
          {socials.length > 0 && (
            <ul className="mt-5 flex gap-3">
              {socials.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-lime-500 hover:text-purple-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-500"
                  >
                    <ChannelLogo channel={s.label} mono />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav aria-label="Footer">
          <p className="label text-lime-500">Explore</p>
          <ul className="mt-3 flex flex-col text-sm">
            {pages.map((p) => (
              <li key={p.href}>
                <Link href={p.href} className={`inline-block py-1.5 hover:text-lime-500 ${focus}`}>
                  {p.label}
                </Link>
              </li>
            ))}
            <li>
              <a href={`mailto:${site.email}`} className={`inline-block py-1.5 hover:text-lime-500 ${focus}`}>
                Contact
              </a>
            </li>
          </ul>
        </nav>

        <div className="sm:col-span-2 lg:col-span-1">
          {/* usePathname suspends on routes with unknown params (cacheComponents), so keep the rest of the footer static. */}
          <Suspense fallback={<div className="min-h-44" />}>
            <FooterCta />
          </Suspense>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-2 px-5 py-4 text-xs text-white/70">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>© {site.name}</span>
            <a
              href="https://startupfa.me/s/pinned?utm_source=pinnedstory.com"
              target="_blank"
              rel="noopener"
              className={`inline-block ${focus}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://startupfa.me/badges/featured-badge-small.webp"
                alt="Pinned - Featured on Startup Fame"
                width={124}
                height={20}
                loading="lazy"
                className="h-5 w-auto"
              />
            </a>
            <a
              href="https://fazier.com/launches/pinnedstory.com"
              target="_blank"
              rel="noopener"
              className={`inline-block ${focus}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://fazier.com/api/v1/public/badges/launch_badges.svg?badge_type=featured&theme=light"
                alt="Pinned - Featured on Fazier"
                width={119}
                height={28}
                loading="lazy"
                className="h-7 w-auto"
              />
            </a>
          </div>
          <ul className="flex gap-5">
            {legal.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={`inline-block py-1.5 hover:text-white ${focus}`}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
