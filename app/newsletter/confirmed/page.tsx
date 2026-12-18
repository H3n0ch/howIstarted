import type { Metadata } from "next";
import Link from "next/link";
import { byLiving, getPublishedPosts } from "../../lib/posts";
import { StoryTile } from "../../stories/StoryTile";

export const metadata: Metadata = { title: "You're in", robots: { index: false } };

/** Where the link in the confirmation email ends: the "yes" as a note on the board, then stories to read until the first issue. */
export default async function ConfirmedPage() {
  const stories = byLiving(await getPublishedPosts()).slice(0, 2);

  return (
    <>
      <section className="overflow-hidden bg-board">
        <div className={`mx-auto max-w-xl px-6 pt-16 sm:pt-20 ${stories.length > 0 ? "pb-40 sm:pb-48" : "pb-20 sm:pb-28"}`}>
          <div className="relative -rotate-2 rounded-2xl bg-lime-500 px-6 pt-12 pb-10 text-center shadow-[0_6px_16px_rgba(46,8,96,0.18)] sm:px-12 sm:pt-14 sm:pb-12">
            {/* Same pin as on the 404 page (app/not-found.tsx). */}
            <span aria-hidden="true" className="absolute top-1 left-1/2 block h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-600 shadow-[0_2px_3px_rgba(0,0,0,0.35)] ring-1 ring-black/10">
              <span className="absolute top-1 left-1 h-2 w-2 rounded-full bg-white/60" />
            </span>
            <span aria-hidden="true" className="thanks-check mx-auto grid h-16 w-16 place-items-center rounded-full bg-purple-600 text-lime-500">
              <svg viewBox="0 0 24 24" className="h-1/2 w-1/2" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                <path className="thanks-check-line" pathLength={1} d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            <h1 className="mt-5 text-5xl font-extrabold sm:text-7xl">You&apos;re in.</h1>
            <p className="mx-auto mt-4 max-w-sm text-lg leading-snug text-balance">
              Your subscription is confirmed. You&apos;ll get new founder stories by email, starting with episode one.
            </p>
          </div>
          {stories.length === 0 && (
            <p className="mt-12 text-center">
              <Link href="/" className="btn-primary">Go to the homepage</Link>
            </p>
          )}
        </div>
      </section>

      {stories.length > 0 && (
        // Pulled up over the edge of the board, so the first screen already shows there is something to read.
        <section className="relative mx-auto -mt-24 max-w-5xl px-5 pb-20 sm:-mt-28 sm:pb-28">
          <h2 className="text-center text-2xl font-extrabold text-balance sm:text-3xl">Start reading while you wait</h2>
          <div className={`mt-7 grid gap-6 ${stories.length > 1 ? "md:grid-cols-2" : "mx-auto max-w-lg"}`}>
            {stories.map((post) => (
              <StoryTile key={post.slug} post={post} />
            ))}
          </div>
          <p className="mt-10 text-center">
            <Link href="/stories" className="btn-primary">See all stories</Link>
          </p>
        </section>
      )}
    </>
  );
}
