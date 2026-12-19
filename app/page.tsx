import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark, SiteName } from "./components/Logo";
import { PinBoardNotes, PinBoardRow, boardNotes } from "./components/PinBoard";
import { getBoardSlots, getCardLines } from "./lib/board";
import { forBoard, getPublishedPosts } from "./lib/posts";
import { site } from "./lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** The home page is the pin board and nothing else: everything it used to list below has its own page. */
export default async function Home() {
  // What the admin pinned stays in its place. Around it, the newest story comes first, then the ones that make a living.
  const [posts, slots, lines] = await Promise.all([getPublishedPosts(), getBoardSlots(), getCardLines()]);
  const notes = await boardNotes(forBoard(posts), slots, lines);

  return (
    <>
      {/* Pin board: the hero text in the middle, stories pinned around it */}
      <section className="hero-board overflow-hidden bg-board">
        <div className="relative mx-auto max-w-7xl px-5 xl:min-h-[980px]">
          <PinBoardNotes notes={notes} />
        <div className="relative mx-auto flex max-w-2xl flex-col items-center pt-16 pb-10 text-center sm:pt-24">
          <p className="label text-purple-600">New stories · Real people · Real numbers</p>
          <h1 className="mt-6 flex items-center gap-4 text-4xl font-extrabold leading-none tracking-tight sm:gap-5 sm:text-6xl">
            <LogoMark className="h-11 w-11 shrink-0 sm:h-20 sm:w-20" />
            <SiteName />
          </h1>
          <p className="mt-5 text-xl font-extrabold text-purple-600 sm:text-3xl">
            A laptop, new tech, <span className="whitespace-nowrap rounded-[0.2em] bg-lime-500 px-[0.22em] pt-[0.02em] pb-[0.08em] text-purple-900">real income.</span>
          </p>
          <p className="mt-4 max-w-xl text-purple-900/75">
            Real people building with AI and making money from their laptop. They show what they built, how they got their first customers, and what it earns, whether that&apos;s <strong className="font-bold text-purple-900">{site.revenueLevels}</strong>.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link
              href="/stories"
              className="group inline-flex items-center gap-3 rounded-full bg-gradient-to-b from-purple-600 to-purple-700 py-2 pr-7 pl-2 text-base font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_1px_2px_rgb(46_8_96/0.3),0_10px_28px_-6px_rgb(74_14_143/0.55)] ring-1 ring-purple-900/40 transition duration-200 hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_2px_4px_rgb(46_8_96/0.3),0_16px_36px_-8px_rgb(74_14_143/0.65)] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600"
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-lime-500 text-purple-900 transition-transform duration-200 group-hover:scale-105">
                <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
                </svg>
              </span>
              Watch or read the stories
            </Link>
            <Link
              href="/share-your-story"
              className="group inline-flex items-center gap-2 rounded-full bg-white/70 px-7 py-3.5 text-base font-semibold text-purple-900 shadow-[0_1px_2px_rgb(46_8_96/0.12),0_8px_24px_-10px_rgb(46_8_96/0.35)] ring-1 ring-purple-900/10 backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:bg-white hover:ring-purple-600/30 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600"
            >
              Get Pinned
              <span aria-hidden="true" className="text-purple-600 transition-transform duration-200 group-hover:translate-x-1">→</span>
            </Link>
          </div>
        </div>
          <PinBoardRow notes={notes} />
        </div>
      </section>

      {/* A few plain sentences under the board, for readers and search engines. */}
      <section className="mx-auto max-w-2xl px-5 py-14 text-center sm:py-16">
        <p className="text-lg leading-relaxed text-pretty text-purple-900/80">
          {site.name} tells the stories of founders who built their own thing: what they did before, what made them
          jump in, and how they got their first customers. Ordinary people, real numbers, and proof that it&apos;s possible.
        </p>
        <p className="mt-5 flex flex-wrap justify-center gap-x-8 gap-y-3 font-semibold text-purple-600">
          <Link href="/stories" className="hover:text-purple-700">
            All stories →
          </Link>
          <Link href="/channels" className="hover:text-purple-700">
            Find your channel →
          </Link>
        </p>
      </section>
    </>
  );
}
