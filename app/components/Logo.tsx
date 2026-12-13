import { site } from "../lib/site";

/** Pinned speech bubble: a lime P, its round hole shows the bubble color. `light` is for dark backgrounds. */
export function LogoMark({ className = "h-9 w-9", light = false }: { className?: string; light?: boolean }) {
  // Theme variables (globals.css), so the mark follows the palette.
  const bubble = light ? "var(--color-lime-500)" : "var(--color-purple-600)";
  const letter = light ? "var(--color-purple-900)" : "var(--color-lime-500)";
  return (
    <svg viewBox="0 0 74 74" className={className} aria-hidden="true">
      <rect width="74" height="58" rx="13" fill={bubble} />
      <path d="M15 55 L15 72 L31 55 Z" fill={bubble} />
      <path d="M25 12.5h14a11 11 0 0 1 0 22h-6v11h-8z" fill={letter} />
      <circle cx="39" cy="23.5" r="4.75" fill={bubble} />
    </svg>
  );
}

/** The site name with a leaning "i" whose dot is a Storyboard pin (see Pin in PinBoard.tsx). Screen readers get the plain word. */
export function SiteName() {
  const [before, after] = site.name.split("i");
  return (
    <span className="whitespace-nowrap">
      <span className="sr-only">{site.name}</span>
      <span aria-hidden="true">
        {before}
        {/* Dotless i, sized in em so the pin scales with the text */}
        <span className="relative mr-[0.08em] ml-[0.01em] inline-block rotate-[10deg] leading-none">
          ı
          <span className="absolute top-[0.05em] left-1/2 h-[0.21em] w-[0.21em] -translate-x-1/2 rounded-full bg-lime-500 shadow-[0_0.035em_0.06em_rgb(0_0_0/0.4)] ring-1 ring-black/10">
            <span className="absolute top-[22%] left-[22%] h-[36%] w-[36%] rounded-full bg-white/70" />
          </span>
        </span>
        {after}
      </span>
    </span>
  );
}

export function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <span className={`text-lg font-extrabold tracking-tight ${light ? "text-white" : "text-purple-900"}`}>
      <SiteName />
    </span>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark light={light} />
      <Wordmark light={light} />
    </span>
  );
}
