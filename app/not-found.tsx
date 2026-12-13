import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

const noteSize = "h-28 w-24 sm:h-52 sm:w-44";
const digit =
  "flex h-full w-full items-center justify-center rounded-xl text-7xl font-extrabold tracking-tighter shadow-[0_6px_16px_rgba(46,8,96,0.18)] sm:rounded-2xl sm:text-9xl";

/** Same pin as on the home page board (PinBoard.tsx), a bit larger for the larger notes. */
function Pin({ className }: { className: string }) {
  return (
    <span className={`absolute z-10 block h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_2px_3px_rgba(0,0,0,0.35)] ring-1 ring-black/10 ${className}`}>
      <span className="absolute top-1 left-1 h-2 w-2 rounded-full bg-white/60" />
    </span>
  );
}

/**
 * 404 for every unknown URL and unpublished story: the number as three notes on the pin board.
 * The zero has come loose and swings from its pin (.loose-note in globals.css). Next sends this
 * file with every page, so it stays a Server Component with CSS-only motion.
 */
export default function NotFound() {
  return (
    <section className="overflow-hidden bg-board">
      <div className="mx-auto flex max-w-2xl flex-col items-center px-5 pt-20 pb-24 text-center sm:pt-24 sm:pb-32">
        <div role="img" aria-label="404" className="flex gap-3 sm:gap-6">
          <div className={`relative -rotate-4 ${noteSize}`}>
            <Pin className="top-1 left-1/2 bg-purple-600" />
            <span className={`${digit} bg-lime-500 text-purple-900`}>4</span>
          </div>
          <div className={`loose-note relative left-2 sm:left-5 ${noteSize}`}>
            <div className="loose-note-swing h-full w-full">
              <span className={`${digit} bg-purple-600 text-white`}>0</span>
            </div>
            {/* Outside the swinging part: the pin stays put. Its spot is the transform-origin of the swing. */}
            <Pin className="top-[8%] left-[30%] bg-lime-500" />
          </div>
          <div className={`relative rotate-3 ${noteSize}`}>
            <Pin className="top-1 left-1/2 bg-purple-600" />
            <span className={`${digit} bg-white text-purple-900 ring-1 ring-purple-900/10`}>4</span>
          </div>
        </div>

        <h1 className="mt-20 text-3xl font-extrabold text-balance sm:mt-24 sm:text-5xl">This page came loose.</h1>
        <p className="mt-4 max-w-md text-lg text-pretty text-purple-900/75">
          It may have moved, or the link has a typo. The founder stories are still on the board.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/stories" className="btn-primary">Read the stories</Link>
          <Link href="/" className="btn-secondary">Go to the homepage</Link>
        </div>
      </div>
    </section>
  );
}
