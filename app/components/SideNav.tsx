"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useSyncExternalStore, type ComponentProps } from "react";
import { site } from "../lib/site";
import { NavIcon, type NavIconName } from "./nav-icons";

type NavLink = { label: string; icon: NavIconName; href: string };

const HOME: NavLink = { label: "Home", icon: "home", href: "/" };
const RANDOM = "/stories/random";

/** Only pages that exist. New ones (ideas, tools, episodes ...) get a line here, or a group of their own. */
const groups: { label: string; links: NavLink[] }[] = [
  {
    label: "Stories",
    links: [
      { label: "All stories", icon: "stories", href: "/stories" },
      { label: "Random story", icon: "random", href: RANDOM },
      { label: "Share your story", icon: "write", href: "/share-your-story" },
    ],
  },
  {
    label: "Learn",
    links: [
      { label: "Find your channel", icon: "compass", href: "/channels" },
      { label: "Newsletter", icon: "mail", href: "/newsletter" },
    ],
  },
  {
    label: site.name,
    links: [
      { label: "About", icon: "people", href: "/about" },
      { label: "Contact us", icon: "message", href: `mailto:${site.email}` },
      ...(site.social.x ? [{ label: "Follow on X", icon: "x" as const, href: site.social.x }] : []),
    ],
  },
];

const CHANGED = "sidenav-change";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

const isOpen = () => document.documentElement.dataset.sidenav === "open";

function toggle() {
  const next = isOpen() ? "closed" : "open";
  document.documentElement.dataset.sidenav = next;
  try {
    localStorage.setItem("sidenav", next);
  } catch {
    // Storage can be blocked: the bar still works, it just isn't remembered.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/**
 * The bar on the left edge with all pages, below the header, opened and closed with the arrow at its top (beside "Home" when open). Closed, a narrow
 * rail with the icons stays. Both move the page to the right (globals.css). The state lives in <html data-sidenav>, set from localStorage before the first
 * paint (layout.tsx), so nothing jumps on load. Below lg there is no room for it, the header has the links there.
 * The home page goes without: it is only the Storyboard.
 */
export function SideNav() {
  // usePathname suspends on routes with unknown params (cacheComponents). Those are never the home page.
  return (
    <Suspense fallback={<Bar pathname={null} />}>
      <RouteBar />
    </Suspense>
  );
}

function RouteBar() {
  const pathname = usePathname();
  return pathname === "/" ? null : <Bar pathname={pathname} />;
}

function Bar({ pathname }: { pathname: string | null }) {
  const open = useSyncExternalStore(subscribe, isOpen, () => false);
  return (
    <div className="hidden lg:block">
      <button
        type="button"
        aria-label={open ? "Close navigation" : "Open navigation"}
        aria-expanded={open}
        aria-controls="sidenav"
        onClick={toggle}
        className="fixed top-[65px] left-2 in-data-[sidenav=open]:left-[10.75rem] z-16 grid size-11 cursor-pointer place-items-center rounded-xl text-purple-900 transition-colors hover:bg-purple-900/5 focus-visible:outline-2 focus-visible:outline-purple-600"
      >
        <NavIcon name={open ? "left" : "right"} className="size-5" />
      </button>
      <nav
        id="sidenav"
        aria-label="All pages"
        className="fixed top-[57px] bottom-0 left-0 z-15 w-15 overflow-y-auto border-r border-line bg-paper px-2 pt-15 pb-6 [scrollbar-width:none] in-data-[sidenav=open]:w-56 in-data-[sidenav=open]:px-3 in-data-[sidenav=open]:pt-3 in-data-[sidenav=open]:[scrollbar-width:thin]"
      >
        {/* Both are in the page and CSS picks one, so the right one is there before the first paint. */}
        <div className="in-data-[sidenav=open]:hidden">
          <Rail pathname={pathname} />
        </div>
        <div className="hidden in-data-[sidenav=open]:block">
          <NavLinks pathname={pathname} />
        </div>
      </nav>
    </div>
  );
}

/** Pages open through the router. Mail, other sites and the random story, which redirects, need a plain link. */
function NavAnchor({ href, ...props }: ComponentProps<"a"> & { href: string }) {
  if (href.startsWith("/") && href !== RANDOM) return <Link href={href} {...props} />;
  return <a href={href} {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })} {...props} />;
}

/** The closed navigation: only the icons, a line between the groups, the name on hover. */
function Rail({ pathname }: { pathname: string | null }) {
  return (
    <div className="flex flex-col divide-y divide-line">
      {[[HOME], ...groups.map((g) => g.links)].map((links) => (
        <ul key={links[0].href} className="flex flex-col gap-1 py-2 first:pt-0">
          {links.map((l) => (
            <li key={l.href}>
              <NavAnchor
                href={l.href}
                title={l.label}
                aria-label={l.label}
                aria-current={pathname === l.href ? "page" : undefined}
                className={`grid size-11 place-items-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-purple-600 ${
                  pathname === l.href ? "bg-lime-100" : "hover:bg-mist"
                }`}
              >
                <NavIcon name={l.icon} className="size-5 text-purple-600" />
              </NavAnchor>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

/** The open navigation: everything in one column, a faint small heading above each group. Measures in px, as on starterstory.com. */
function NavLinks({ pathname }: { pathname: string | null }) {
  const item = ({ label, icon, href }: NavLink) => {
    const current = pathname === href;
    return (
      <NavAnchor
        href={href}
        aria-current={current ? "page" : undefined}
        className={`flex items-center gap-[10px] rounded-lg px-[10px] py-[8px] text-[14px] leading-[20px] font-medium text-purple-900 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-purple-600 ${
          current ? "bg-lime-100" : "hover:bg-mist"
        }`}
      >
        <NavIcon name={icon} className="size-[18px] text-purple-600" />
        {label}
      </NavAnchor>
    );
  };
  return (
    <>
      {/* Leaves room for the arrow beside it. */}
      <div className="mr-11">{item(HOME)}</div>
      {groups.map((g) => (
        <section key={g.label} aria-label={g.label}>
          <p className="mt-[13px] mb-[5px] px-[10px] text-[10px] leading-[16px] font-medium tracking-[0.1em] text-purple-900/40 uppercase">{g.label}</p>
          <ul>
            {g.links.map((l) => (
              <li key={l.href}>{item(l)}</li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
