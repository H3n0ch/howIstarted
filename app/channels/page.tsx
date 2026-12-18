import type { Metadata } from "next";
import Link from "next/link";
import { getChannelData, type Bar } from "../lib/channel-data";
import { SHOW_STORY_COUNTS } from "../lib/channel-ranking";
import { getLiveHubs } from "../lib/hubs";
import { ChannelFinder } from "./ChannelFinder";

export const metadata: Metadata = {
  title: "Find your channel",
  alternates: { canonical: "/channels" },
  description: "Describe what you're building and see where founders got their first paying customer, counted from real stories.",
};

function Totals({ title, text, bars }: { title: string; text: string; bars: Bar[] }) {
  return (
    <section className="card-luxe rounded-3xl p-6">
      <h3 className="text-lg font-extrabold">{title}</h3>
      <p className="mt-1 text-sm text-purple-900/70">{text}</p>
      <ul className="mt-5 flex flex-col gap-4">
        {bars.map((b) => (
          <li key={b.label}>
            <div className="flex items-baseline justify-between gap-4 text-sm">
              <span className="font-semibold">{b.label}</span>
              <span className="shrink-0 tabular-nums text-purple-900/75">{b.note}</span>
            </div>
            <div aria-hidden="true" className="mt-1.5 h-2 rounded-full bg-lime-300/60">
              <div className="h-full rounded-full bg-purple-600" style={{ width: `${b.value}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function ChannelsPage() {
  const [{ stories, totals }, hubs] = await Promise.all([getChannelData(), getLiveHubs()]);
  const panels = [
    totals.tactics && {
      title: "What got the first customers",
      text: SHOW_STORY_COUNTS ? `Answers from ${totals.tactics.founders} founders.` : "What founders told us.",
      bars: totals.tactics.bars,
    },
    totals.today && {
      title: "Where customers come from today",
      text: SHOW_STORY_COUNTS ? `Average share per channel, from ${totals.today.founders} founders.` : "Average share per channel.",
      bars: totals.today.bars,
    },
    totals.failed && {
      title: "Tried, but brought nothing",
      text: SHOW_STORY_COUNTS ? `Answers from ${totals.failed.founders} founders.` : "What founders told us.",
      bars: totals.failed.bars,
    },
  ].filter((p) => p !== null);

  return (
    <div className="mx-auto max-w-4xl px-5 pt-14 pb-16 sm:pt-20 sm:pb-24">
      <p className="label text-purple-600">Channel finder</p>
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
        Where will your first customers come from?
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-purple-900/80">
        Every channel takes time, money and effort to build, and you don&apos;t know what will come of it. Our data helps you
        focus on the ones most likely to bring your first customers, based on your product and what other founders did before you.
      </p>
      <p className="mt-3 max-w-2xl text-purple-900/70">Counted from the stories on this site, not AI advice.</p>

      <div className="mt-10">
        {stories.length > 0 ? (
          <ChannelFinder stories={stories} hubs={Object.fromEntries(hubs.map((h) => [h.channel, h.path]))} />
        ) : (
          <p className="card-luxe rounded-3xl p-8 text-purple-900/70">
            The first stories are being written right now. Check back soon.
          </p>
        )}
      </div>

      {panels.length > 0 && (
        <div className="mt-16">
          <h2 className="text-2xl font-extrabold sm:text-3xl">How they did it, and what came after</h2>
          <div className={`mt-6 grid items-start gap-5 ${panels.length > 1 ? "md:grid-cols-2" : ""}`}>
            {panels.map((p) => (
              <Totals key={p.title} {...p} />
            ))}
          </div>
        </div>
      )}

      <section className="mt-16 max-w-2xl">
        <h2 className="text-2xl font-extrabold">How to read this</h2>
        <p className="mt-3 leading-relaxed text-purple-900/80">
          Every founder here got paying customers, so this shows what worked for them. It doesn&apos;t promise the same for you.{" "}
          {SHOW_STORY_COUNTS
            ? "The fewer stories behind a number, the more it can still change, so we always show how many there are."
            : "We're still early, so the order can change."}{" "}
          New stories are added as they go live.
        </p>
        <p className="mt-4 leading-relaxed text-purple-900/80">
          Already have paying customers?{" "}
          <Link href="/share-your-story" className="font-semibold text-purple-600 underline underline-offset-2 hover:text-purple-700">
            Share your story
          </Link>{" "}
          and your numbers help the next founder.
        </p>
      </section>
    </div>
  );
}
