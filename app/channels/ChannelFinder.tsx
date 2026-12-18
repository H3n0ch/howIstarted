"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { ChannelLogo } from "../components/ChannelLogo";
import {
  channelName,
  FINDER_TYPES,
  guessProductType,
  isWebAddress,
  rankChannels,
  SHOW_STORY_COUNTS,
  similarStories,
  timeLabel,
  TYPE_MIN_STORIES,
  verdict,
  type ChannelStory,
} from "../lib/channel-ranking";

const countStories = (n: number) => `${n} ${n === 1 ? "story" : "stories"}`;
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600";
const focusOnDark = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-500";

/**
 * Type an idea or pick a product type, see where similar founders got their first customer.
 * Runs in the browser on the published stories, so what visitors type is never sent or stored.
 * `hubs`: the channels with a page of their own, and its path.
 */
export function ChannelFinder({ stories: all, hubs }: { stories: ChannelStory[]; hubs: Record<string, string> }) {
  const inputId = useId();
  const [draft, setDraft] = useState("");
  const [idea, setIdea] = useState("");
  const [type, setType] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    if (isWebAddress(text)) {
      setIdea("");
      setHint("We can't read websites yet. Describe what you sell in one sentence instead.");
      return;
    }
    const guess = guessProductType(text);
    setIdea(text);
    setType(guess);
    setHint(guess ? null : "We couldn't tell what kind of product this is. Pick the closest one below.");
  }

  const ofType = type ? all.filter((s) => s.type === type) : all;
  const isTooFew = type !== null && ofType.length < TYPE_MIN_STORIES;
  const shown = isTooFew ? all : ofType;
  const rows = rankChannels(shown);
  // Only a channel that is really ahead gets the lime highlight, never one of several that are level.
  const hasLeader = rows.length > 1 && rows[0].channel !== "other" && rows[0].count > rows[1].count;
  const typeLabel = FINDER_TYPES.find((t) => t.value === type)?.label;
  const similar = idea ? similarStories(idea, type, all) : [];
  const options = [
    { value: null, label: "All products", count: all.length },
    ...FINDER_TYPES.map((t) => ({ value: t.value, label: t.label, count: all.filter((s) => s.type === t.value).length })),
  ];

  return (
    <div className="card-plain overflow-hidden rounded-3xl">
      <div className="bg-purple-900 p-5 text-white sm:p-8">
        <form onSubmit={submit}>
          <label htmlFor={inputId} className="text-xl font-extrabold tracking-tight sm:text-2xl">
            What are you building?
          </label>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              id={inputId}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={300}
              autoComplete="off"
              placeholder="e.g. An invoicing tool for freelancers"
              className="field focus:ring-3 focus:ring-lime-500 sm:flex-1"
            />
            <button type="submit" className="btn cursor-pointer bg-lime-500 text-purple-900 hover:bg-lime-300 focus-visible:outline-lime-500">
              Find my channels
            </button>
          </div>
          <p role="status" className={hint ? "mt-3 text-sm font-medium text-lime-300" : "sr-only"}>
            {hint}
          </p>
        </form>

        <div role="group" aria-label="Product type" className="mt-5 flex flex-wrap gap-2">
          {options.map((o) => {
            const active = o.value === type;
            return (
              <button
                key={o.label}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setType(o.value);
                  setHint(null);
                }}
                className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition-colors ${focusOnDark} ${
                  active ? "bg-lime-300 text-purple-900" : "bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                {o.label}
                {SHOW_STORY_COUNTS && (
                  <span className={`ml-1.5 tabular-nums ${active ? "text-purple-900/75" : "text-white/75"}`}>{o.count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-5 sm:p-8">
        <div aria-live="polite">
          {isTooFew && (
            <p className="mb-2 text-sm font-medium text-purple-700">
              {SHOW_STORY_COUNTS
                ? `${typeLabel}: ${ofType.length === 0 ? "no stories yet" : `only ${countStories(ofType.length)} so far`}`
                : `${typeLabel}: not enough stories yet`}
              , so this shows all products.
            </p>
          )}
          <h3 className="text-xl font-extrabold text-balance sm:text-2xl">{verdict(rows)}</h3>
          <p className="mt-1.5 text-sm text-purple-900/70">
            Where the first paying customer came from. {type && !isTooFew ? typeLabel : "All products"}
            {SHOW_STORY_COUNTS ? `, ${countStories(shown.length)}.` : ". Still early, so this can change as we add stories."}
          </p>
        </div>

        <ul className="-mx-3 mt-5 flex flex-col gap-1 sm:-mx-4">
          {rows.map((r, i) => {
            const leads = hasLeader && i === 0;
            const time = timeLabel(r.days);
            return (
              <li key={r.channel} className={`grid grid-cols-[auto_1fr] gap-x-4 rounded-2xl p-3 sm:p-4 ${leads ? "bg-lime-300" : ""}`}>
                <span aria-hidden="true" className={`grid h-11 w-11 place-items-center rounded-xl ${leads ? "bg-white" : "bg-lime-100"}`}>
                  <ChannelLogo channel={r.channel} />
                </span>
                <div className="min-w-0">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="font-bold">
                      {hubs[r.channel] ? (
                        <Link href={hubs[r.channel]} className={`rounded-sm text-purple-600 hover:underline ${focus}`}>
                          {channelName(r.channel)}
                        </Link>
                      ) : (
                        channelName(r.channel)
                      )}
                    </p>
                    {SHOW_STORY_COUNTS && (
                      <p className="shrink-0 text-sm font-semibold tabular-nums">
                        {r.count} of {shown.length}
                      </p>
                    )}
                  </div>
                  <div aria-hidden="true" className={`mt-1.5 h-2 rounded-full ${leads ? "bg-white/70" : "bg-lime-100"}`}>
                    <div
                      className="h-full rounded-full bg-purple-600 transition-[width] duration-300 motion-reduce:transition-none"
                      style={{ width: `${(r.count / shown.length) * 100}%` }}
                    />
                  </div>
                  <p className={`mt-2 text-sm leading-relaxed ${leads ? "text-purple-900/80" : "text-purple-900/70"}`}>
                    {time && `Time to first payment: ${time}. `}
                    {r.stories.slice(0, 3).map((s, n) => (
                      <span key={s.slug}>
                        {n > 0 ? ", " : "Read: "}
                        <Link href={`/stories/${s.slug}`} className={`rounded-sm font-semibold text-purple-600 hover:underline ${focus}`}>
                          {s.product}
                        </Link>
                      </span>
                    ))}
                    {r.stories.length > 3 && (SHOW_STORY_COUNTS ? ` and ${r.stories.length - 3} more` : " and more")}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>

        {similar.length > 0 && (
          <div className="mt-8 border-t border-line pt-7">
            <h3 className="text-lg font-extrabold">Stories closest to your idea</h3>
            <ul className="mt-4 grid gap-3 md:grid-cols-3">
              {similar.map((s) => (
                <li key={s.slug}>
                  <Link
                    href={`/stories/${s.slug}`}
                    className={`flex h-full flex-col rounded-2xl bg-lime-100 p-4 transition-colors hover:bg-lime-300 ${focus}`}
                  >
                    <span className="text-sm font-semibold text-purple-600">via {channelName(s.channel)}</span>
                    <span className="mt-1 leading-snug font-bold">{s.title}</span>
                    <span className="mt-auto pt-3 text-sm text-purple-900/70">{s.product}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
