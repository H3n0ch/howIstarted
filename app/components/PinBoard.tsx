import Image from "next/image";
import Link from "next/link";
import type { PublicPost } from "../lib/posts";
import { CHANNELS, labelOf } from "../lib/taxonomy";
import { VideoNote } from "./VideoNote";

/** One note on the board: a published story, or a teaser while there are not enough stories yet. */
type Note =
  | { kind: "story"; post: PublicPost }
  | { kind: "teaser"; label: string; title: string; text: string; href: string; tone: Tone }
  | { kind: "video"; src: string; label: string; title: string; href: string };

type Tone = "white" | "lime" | "purple" | "dark";

const tones: Record<Tone, string> = {
  white: "bg-white text-purple-900",
  lime: "bg-lime-300 text-purple-900",
  purple: "bg-purple-600 text-white",
  dark: "bg-purple-900 text-white",
};

// Honest placeholders: no invented founders or numbers, only what is coming.
const teasers: Exclude<Note, { kind: "story" }>[] = [
  { kind: "teaser", label: "Episode 01", title: "$?K/month via Reddit", text: "Recording now.", href: "/newsletter", tone: "white" },
  { kind: "video", src: "/places/bali.mp4", label: "Laptop life", title: "Bali, 9:00: surf, then support", href: "#episodes" },
  { kind: "teaser", label: "Episode 02", title: "$?K/month via cold DMs", text: "Recording now.", href: "/newsletter", tone: "lime" },
  { kind: "teaser", label: "Your story?", title: "Built it with AI?", text: "Pin your story here.", href: "/apply", tone: "purple" },
  { kind: "teaser", label: "Episode 03", title: "$?K/month via SEO", text: "Recording now.", href: "/newsletter", tone: "white" },
  { kind: "teaser", label: "First customer", title: "Day 1 → $100", text: "The first post, the first DM.", href: "#episodes", tone: "lime" },
  { kind: "teaser", label: "Laptop life", title: "Chiang Mai", text: "Co-working for under $100 a month.", href: "#episodes", tone: "purple" },
  { kind: "teaser", label: "No code?", title: "Built with Lovable", text: "No coding background needed.", href: "#episodes", tone: "white" },
  { kind: "teaser", label: "Laptop life", title: "Mexico City", text: "Same time zone as US customers.", href: "#episodes", tone: "dark" },
  { kind: "teaser", label: "Real numbers", title: "$2K–10K a month", text: "On screen, not rounded up.", href: "#episodes", tone: "lime" },
  { kind: "teaser", label: "Side project", title: "Kept the day job", text: "Most started next to one.", href: "#episodes", tone: "white" },
  { kind: "teaser", label: "Episode 04", title: "$?K/month via X", text: "Recording now.", href: "/newsletter", tone: "purple" },
];

/**
 * Spots around the centered title (xl and up). x is the note's left edge in px from the
 * middle of the hero, y its top in px. Spaced so notes never cover each other.
 */
const spots = [
  // left of the title
  { x: -560, y: 30, rotate: "-rotate-6" },
  { x: -500, y: 265, rotate: "rotate-3" },
  { x: -570, y: 500, rotate: "-rotate-2" },
  { x: -440, y: 735, rotate: "rotate-4" },
  // right of the title (mirrored: 192px is the note width)
  { x: 368, y: 25, rotate: "rotate-5" },
  { x: 308, y: 260, rotate: "-rotate-3" },
  { x: 378, y: 495, rotate: "rotate-2" },
  { x: 248, y: 730, rotate: "-rotate-5" },
  // under the buttons
  { x: -210, y: 585, rotate: "-rotate-3" },
  { x: 18, y: 595, rotate: "rotate-4" },
  { x: -200, y: 820, rotate: "rotate-2" },
  { x: 16, y: 830, rotate: "-rotate-2" },
];

// Pins in brand colors only, always contrasting with the note they hold.
const pinByTone: Record<Tone, string> = {
  white: "bg-purple-600",
  lime: "bg-purple-900",
  purple: "bg-lime-500",
  dark: "bg-lime-500",
};
const pinCycle = ["bg-purple-600", "bg-lime-500", "bg-purple-900"];

function pinColor(note: Note, i: number) {
  return note.kind === "teaser" ? pinByTone[note.tone] : pinCycle[i % pinCycle.length];
}

export function boardNotes(posts: PublicPost[]): Note[] {
  const stories: Note[] = posts.slice(0, spots.length).map((post) => ({ kind: "story", post }));
  return [...stories, ...teasers].slice(0, spots.length);
}

function Pin({ color }: { color: string }) {
  return (
    <span aria-hidden="true" className="absolute -top-2 left-1/2 z-10 -translate-x-1/2">
      <span className={`block h-4 w-4 rounded-full ${color} shadow-[0_2px_3px_rgba(0,0,0,0.35)] ring-1 ring-black/10`} />
      <span className="absolute top-1 left-1 h-1.5 w-1.5 rounded-full bg-white/60" />
    </span>
  );
}

function NoteCard({ note }: { note: Note }) {
  if (note.kind === "video") {
    return <VideoNote src={note.src} label={note.label} title={note.title} href={note.href} />;
  }
  if (note.kind === "teaser") {
    return (
      <Link href={note.href} className={`block rounded-xl p-4 ${tones[note.tone]}`}>
        <span className="label opacity-70">{note.label}</span>
        <span className="mt-1.5 block text-lg leading-tight font-extrabold">{note.title}</span>
        <span className="mt-1 block text-sm opacity-75">{note.text}</span>
      </Link>
    );
  }
  const { post } = note;
  const channel = labelOf(CHANNELS, post.channel);
  return (
    <Link href={`/stories/${post.slug}`} className="block overflow-hidden rounded-xl bg-white text-purple-900">
      {post.product_image && (
        <div className="relative aspect-2/1 border-b border-line">
          <Image src={post.product_image} alt="" fill sizes="220px" className="object-cover object-top" />
          {post.youtube_id && (
            <span className="absolute inset-0 flex items-center justify-center bg-purple-900/20" aria-hidden="true">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-purple-900 shadow-md">
                <svg viewBox="0 0 16 16" className="ml-0.5 h-3.5 w-3.5" fill="currentColor"><path d="M4 2.5v11l9.5-5.5z" /></svg>
              </span>
            </span>
          )}
        </div>
      )}
      <div className="p-3.5">
        {post.revenue_monthly_usd != null && (
          <span className="block text-xl leading-none font-extrabold text-purple-600">
            ${post.revenue_monthly_usd.toLocaleString("en-US")}
            <span className="text-sm">/mo</span>
          </span>
        )}
        <span className="mt-1.5 line-clamp-2 block text-sm leading-snug font-bold">{post.title}</span>
        <span className="mt-1.5 block text-xs font-semibold text-purple-900/60">
          {post.product_name}
          {channel && ` · via ${channel}`}
        </span>
      </div>
    </Link>
  );
}

const noteFrame =
  "shadow-[0_6px_16px_rgba(46,8,96,0.18)] transition duration-300 hover:z-20 hover:-translate-y-1 hover:rotate-0 hover:shadow-[0_14px_30px_rgba(46,8,96,0.25)] focus-within:rotate-0";

/** Notes pinned around the hero text on wide screens. Decorative layout, real links. */
export function PinBoardNotes({ notes }: { notes: Note[] }) {
  return (
    <ul className="pointer-events-none absolute inset-0 hidden xl:block" aria-label="Stories on the board">
      {notes.map((note, i) => (
        <li
          key={i}
          className={`pointer-events-auto absolute w-48 ${spots[i].rotate} ${noteFrame}`}
          style={{ left: `calc(50% + ${spots[i].x}px)`, top: spots[i].y }}
        >
          <Pin color={pinColor(note, i)} />
          <NoteCard note={note} />
        </li>
      ))}
    </ul>
  );
}

const smallTilts = ["-rotate-3", "rotate-2", "-rotate-1", "rotate-3", "-rotate-2", "rotate-1"];

/** The same notes below the hero text on smaller screens: wrapped and slightly overlapping, all visible at once. */
export function PinBoardRow({ notes }: { notes: Note[] }) {
  return (
    <ul className="mt-14 flex flex-wrap justify-center gap-x-3 gap-y-6 pb-10 xl:hidden" aria-label="Stories on the board">
      {notes.map((note, i) => (
        <li
          key={i}
          className={`relative w-[calc(50%-0.75rem)] text-left sm:w-44 ${smallTilts[i % smallTilts.length]} ${i % 3 === 1 ? "sm:translate-y-4" : ""} ${noteFrame}`}
        >
          <Pin color={pinColor(note, i)} />
          <NoteCard note={note} />
        </li>
      ))}
    </ul>
  );
}
