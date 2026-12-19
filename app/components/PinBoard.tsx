import Link from "next/link";
import type { BoardSlot } from "../lib/board";
import { BOARD_STORY_PLACES } from "../lib/board-places";
import { channelName } from "../lib/channel-ranking";
import { isLightImage } from "../lib/image-tone";
import { cardLead, cardRevenue, type PublicPost } from "../lib/posts";
import { site } from "../lib/site";
import { TOOLS, labelOf } from "../lib/taxonomy";
import { BoardCanvas } from "./BoardCanvas";
import { ChannelMark } from "./ChannelLogo";
import { NewsletterForm } from "./NewsletterForm";
import { NoteImage } from "./NoteImage";
import { VideoNote } from "./VideoNote";

/** One note on the board: a published story, the newsletter, or a teaser while there are not enough stories yet. */
export type Note =
  | { kind: "story"; post: PublicPost; tone: Tone; /** Written by the admin, replaces the automatic big line. */ line?: string }
  | { kind: "teaser"; label: string; title: string; text: string; href: string; tone: Tone }
  | { kind: "video"; src: string; label: string; title: string; href: string }
  | { kind: "pick"; post: PublicPost; tools: readonly string[] }
  | { kind: "newsletter" };

type Tone = "white" | "lime" | "soft" | "pale" | "purple" | "dark";

const tones: Record<Tone, string> = {
  white: "bg-white text-purple-900 ring-1 ring-purple-900/10",
  lime: "bg-lime-300 text-purple-900",
  soft: "bg-lime-500 text-purple-900",
  pale: "bg-lime-500 text-purple-900",
  purple: "bg-purple-600 text-white",
  dark: "bg-purple-900 text-white",
};

/** A story with a light product image gets one of these in turn, so image and card don't blend. Two colors only, to keep the board calm. The others stay white. */
const colorTones = ["dark", "dark", "lime"] as const satisfies readonly Tone[];

/**
 * "Pinned today": the tool of the week, an editor's pick from the story's own tools
 * (applications.tools, slugs from TOOLS). Change weekly. Hidden while the story is unpublished.
 * Later: a TOOL_LINKS map (tool slug → affiliate URL, rel="sponsored") can link each tool name.
 */
const toolPick = { slug: "stackpatrol", tools: ["claude", "stripe"] } as const;

// Honest placeholders: no invented founders or numbers, only what is coming.
type Teaser = Extract<Note, { kind: "teaser" }>;
const yourStory: Teaser = { kind: "teaser", label: "Your story?", title: "Built it with AI?", text: "Pin your story here.", href: "/share-your-story", tone: "purple" };
const teasers: Teaser[] = [
  { kind: "teaser", label: "Episode 01", title: "$?K/month via Reddit", text: "Recording now.", href: "/newsletter", tone: "white" },
  { kind: "teaser", label: "Episode 02", title: "$?K/month via cold DMs", text: "Recording now.", href: "/newsletter", tone: "pale" },
  { kind: "teaser", label: "Episode 03", title: "$?K/month via SEO", text: "Recording now.", href: "/newsletter", tone: "white" },
  { kind: "teaser", label: "First customer", title: "Day 1 → $100", text: "The first post, the first DM.", href: "/stories", tone: "soft" },
  { kind: "teaser", label: "No code?", title: "Built with Lovable", text: "No coding background needed.", href: "/stories", tone: "white" },
  { kind: "teaser", label: "Laptop life", title: "Mexico City", text: "Same time zone as US customers.", href: "/about#laptop-life", tone: "dark" },
  { kind: "teaser", label: "Real numbers", title: site.revenueLevels, text: "We want all of these stories.", href: "/stories", tone: "pale" },
  { kind: "teaser", label: "Side project", title: "Kept the day job", text: "Most started next to one.", href: "/stories", tone: "white" },
  { kind: "teaser", label: "Episode 04", title: "$?K/month via X", text: "Recording now.", href: "/newsletter", tone: "purple" },
];

const chiangMai: Note = { kind: "video", src: "/places/chiang-mai.mp4", label: "Laptop life", title: "Chiang Mai: co-working under $100 a month", href: "/about#laptop-life" };

/**
 * What goes in each spot, in spot order. `place` is the number the admin picks in /admin/board; what is pinned
 * there wins (board_slots). Otherwise "story" takes the next story, the newest on place 1, or a teaser while
 * there are too few stories. Without a place the spot is fixed: the top left one only has room for a short note,
 * and the newsletter always stays. The last left spot and the two lowest ones have the least room below them.
 */
type Slot = { place?: number; fill: "story" | "pick" | Note };
const plan: Slot[] = [
  // left
  { fill: "pick" }, { place: 5, fill: "story" }, { place: 6, fill: "story" }, { place: 9, fill: chiangMai },
  // right, the newsletter always on top
  { fill: { kind: "newsletter" } }, { place: 4, fill: "story" }, { place: 7, fill: "story" }, { place: 2, fill: "story" },
  // under the buttons
  { place: 1, fill: "story" }, { place: 3, fill: "story" }, { place: 8, fill: "story" }, { place: 10, fill: yourStory },
];

/**
 * Spots around the centered title (xl and up). x is the note's left edge in px from the
 * middle of the hero, y its top in px. Spaced for notes with a product image (about 250px
 * tall), so notes never cover each other; only the top left spot is for a short one. This is the default layout: visitors
 * can drag the notes, which is remembered in their own browser (BoardCanvas.tsx).
 */
const spots: { x: number; y: number; storyY?: number; rotate: string }[] = [
  // left of the title
  { x: -540, y: 18, rotate: "-rotate-6" },
  { x: -490, y: 146, rotate: "rotate-3" },
  { x: -550, y: 408, rotate: "-rotate-2" },
  { x: -430, y: 664, rotate: "rotate-4" },
  // right of the title
  { x: 360, y: 20, rotate: "rotate-5" },
  { x: 305, y: 280, rotate: "-rotate-3" },
  { x: 414, y: 530, rotate: "rotate-2" },
  { x: 208, y: 590, rotate: "-rotate-5" },
  // under the buttons
  { x: -215, y: 462, rotate: "-rotate-3" },
  { x: -4, y: 470, rotate: "rotate-4" },
  { x: -205, y: 722, rotate: "rotate-2" },
  // A story is taller than the note that usually hangs here, so it starts higher to stay on the board.
  { x: -2, y: 748, storyY: 726, rotate: "-rotate-2" },
];

/** Place number (null: fixed) and position of every spot, in the order of boardNotes(), for the map in /admin/board. */
export const boardMap = plan.map(({ place }, i) => ({ place: place ?? null, x: spots[i].x, y: spots[i].y }));

// Pins in brand colors only, always contrasting with the note they hold.
const pinByTone: Record<Tone, string> = {
  white: "bg-purple-600",
  lime: "bg-purple-900",
  soft: "bg-purple-900",
  pale: "bg-purple-600",
  purple: "bg-lime-500",
  dark: "bg-lime-500",
};
const pinCycle = ["bg-purple-600", "bg-lime-500", "bg-purple-900"];

function pinColor(note: Note, i: number) {
  if (note.kind === "teaser" || (note.kind === "story" && note.tone !== "white")) return pinByTone[note.tone];
  if (note.kind === "pick") return pinByTone.white;
  if (note.kind === "newsletter") return pinByTone.lime;
  return pinCycle[i % pinCycle.length];
}

/** `posts` in board order (forBoard), `slots` as pinned in the admin, `lines` the big lines written there, by slug. */
export async function boardNotes(posts: PublicPost[], slots: BoardSlot[] = [], lines: Record<string, string> = {}): Promise<Note[]> {
  const bySlug = new Map(posts.map((p) => [p.slug, p]));
  const pinned = new Map(slots.map((s) => [s.slot, s]));
  const pinnedSlugs = new Set(slots.filter((s) => s.kind === "story").map((s) => s.slug));
  const rest = posts.filter((p) => !pinnedSlugs.has(p.slug));

  // Place by place, so the next story always goes to the lowest free number.
  const storyAt = new Map<number, PublicPost>();
  const places = plan.flatMap((s) => (s.place ? [{ place: s.place, fill: s.fill }] : [])).sort((a, b) => a.place - b.place);
  for (const { place, fill } of places) {
    const pin = pinned.get(place);
    if (pin?.kind === "video") continue;
    // A pinned story that is hidden right now leaves its place to the next one.
    const post = (pin?.slug && bySlug.get(pin.slug)) || (fill === "story" ? rest.shift() : undefined);
    if (post) storyAt.set(place, post);
  }

  const shown = [...storyAt];
  const light = await Promise.all(shown.map(([, p]) => (p.product_image ? isLightImage(p.product_image) : false)));
  // Counted in place order, over the light stories only.
  const toneAt = new Map(
    shown.map(([place], i): [number, Tone] => [
      place,
      light[i] ? colorTones[light.slice(0, i).filter(Boolean).length % colorTones.length] : "white",
    ]),
  );

  let nextTeaser = 0;
  const teaser = () => teasers[nextTeaser++ % teasers.length];
  return plan.map(({ place = 0, fill }): Note => {
    const pin = pinned.get(place);
    if (pin?.kind === "video" && pin.video_url) {
      const href = pin.slug ? `/stories/${pin.slug}` : "/stories";
      return { kind: "video", src: pin.video_url, label: pin.label ?? "", title: pin.title ?? "", href };
    }
    const post = storyAt.get(place);
    if (post) return { kind: "story", post, tone: toneAt.get(place) ?? "white", line: lines[post.slug] };
    if (fill === "story") return teaser();
    if (fill === "pick") {
      const pick = bySlug.get(toolPick.slug);
      return pick ? { kind: "pick", post: pick, tools: toolPick.tools } : teaser();
    }
    return fill;
  });
}

/** What leads a story card when the admin wrote nothing. */
function autoLine(post: PublicPost) {
  return {
    // A small revenue is not the headline: then a fast start or the founder's strongest fact takes its place.
    revenue: cardRevenue(post),
    lead: cardLead(post, "to 1st customer"),
    // "via Other" says nothing, so that one is left out.
    channel: post.channel && post.channel !== "other" ? post.channel : null,
  };
}

/** The automatic big line as plain text, for /admin/board. */
export function autoLineText(post: PublicPost): string {
  const { revenue, lead, channel } = autoLine(post);
  return [
    revenue != null && `$${revenue.toLocaleString("en-US")}/mo`,
    lead && `${lead.value} ${lead.label}`,
    channel && `via ${channelName(channel)}`,
  ]
    .filter(Boolean)
    .join(" ");
}

/** `left` moves the pin off-center, for a note whose badge sits at the top right. */
function Pin({ color, left = false }: { color: string; left?: boolean }) {
  return (
    <span aria-hidden="true" className={`absolute -top-2 z-20 -translate-x-1/2 ${left ? "left-[34%]" : "left-1/2"}`}>
      <span className={`block h-4 w-4 rounded-full ${color} shadow-[0_2px_3px_rgba(0,0,0,0.35)] ring-1 ring-black/10`} />
      <span className="absolute top-1 left-1 h-1.5 w-1.5 rounded-full bg-white/60" />
    </span>
  );
}

function NoteCard({ note }: { note: Note }) {
  if (note.kind === "video") {
    return <VideoNote src={note.src} label={note.label} title={note.title} href={note.href} />;
  }
  if (note.kind === "pick") {
    return (
      <Link href={`/stories/${note.post.slug}`} className={`relative block rounded-xl p-4 pt-5 ${tones.white}`}>
        <span className="absolute -top-3 -right-6 z-10 rotate-6">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-orange-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-[0_2px_6px_rgb(234_88_12/0.35)]">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-white" />
            Featured this week
          </span>
        </span>
        <span className="block text-sm font-bold">Tool behind {note.post.product_name}</span>
        <span className="mt-0.5 block text-lg leading-tight font-extrabold text-purple-600">
          {note.tools.map((t) => labelOf(TOOLS, t)).join(" + ")}
        </span>
        <span className="mt-1.5 block text-sm opacity-75">How they built it&nbsp;→</span>
      </Link>
    );
  }
  if (note.kind === "newsletter") {
    return (
      <div className={`rounded-xl p-4 ${tones.lime}`}>
        <NewsletterForm
          source="home"
          compact
          intro={
            <>
              <p className="label opacity-70">Newsletter</p>
              <p className="mt-1.5 mb-3 text-lg leading-tight font-extrabold">Real founder stories in your inbox.</p>
            </>
          }
        />
      </div>
    );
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
  const { post, tone, line } = note;
  const onDark = tone === "dark" || tone === "purple";
  const leadColor = onDark ? "text-lime-500" : "text-purple-600";
  const { revenue, lead, channel } = autoLine(post);
  return (
    <Link href={`/stories/${post.slug}`} className={`block overflow-hidden rounded-xl ${tones[tone]}`}>
      {post.product_image && (
        <NoteImage src={post.product_image}>
          {post.youtube_id && (
            <span className="absolute inset-0 flex items-center justify-center bg-purple-900/20" aria-hidden="true">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-purple-900 shadow-md">
                <svg viewBox="0 0 16 16" className="ml-0.5 h-3.5 w-3.5" fill="currentColor"><path d="M4 2.5v11l9.5-5.5z" /></svg>
              </span>
            </span>
          )}
        </NoteImage>
      )}
      <div className="p-3.5 max-sm:p-5">
        {/* The channel is as big as the revenue: how they got there counts as much as how much it makes. */}
        {line && <span className={`block text-xl leading-tight font-extrabold break-words max-sm:text-3xl max-sm:leading-tight ${leadColor}`}>{line}</span>}
        {!line && (revenue != null || lead || channel) && (
          <span className={`flex flex-wrap items-baseline gap-x-1.5 gap-y-1 text-xl leading-none font-extrabold max-sm:text-3xl max-sm:leading-none ${leadColor}`}>
            {revenue != null && (
              <span>
                ${revenue.toLocaleString("en-US")}
                <span className="text-sm">/mo</span>
              </span>
            )}
            {lead && (
              <span>
                {lead.value}
                <span className="text-sm"> {lead.label}</span>
              </span>
            )}
            {channel && (
              <span className="inline-flex items-baseline gap-1.5">
                <span className="text-sm">via</span>
                <span><ChannelMark channel={channel} /></span>
              </span>
            )}
          </span>
        )}
        <span className="mt-1.5 line-clamp-2 block text-sm leading-snug font-bold max-sm:mt-2.5 max-sm:text-lg">{post.title}</span>
        <span className={`mt-1.5 block text-xs font-semibold max-sm:mt-2 max-sm:text-sm ${onDark ? "text-white/75" : tone === "white" ? "text-purple-900/60" : "text-purple-900/75"}`}>
          {post.product_name}
        </span>
      </div>
    </Link>
  );
}

const noteFrame =
  "rounded-xl shadow-[0_6px_16px_rgba(46,8,96,0.18)] transition duration-300 hover:z-20 hover:-translate-y-1 hover:rotate-0 hover:shadow-[0_14px_30px_rgba(46,8,96,0.25)] focus-within:rotate-0";

/** Notes pinned around the hero text on wide screens. Decorative layout, real links. */
export function PinBoardNotes({ notes }: { notes: Note[] }) {
  return (
    <BoardCanvas
      spots={spots.map(({ x, y, storyY }, i) => ({ x, y: notes[i].kind === "story" ? (storyY ?? y) : y }))}
      items={notes.map((note, i) => ({
        className: `${spots[i].rotate} ${noteFrame}`,
        resetOnLoad: note.kind === "newsletter",
        card: (
          <>
            <Pin color={pinColor(note, i)} left={note.kind === "pick"} />
            <NoteCard note={note} />
          </>
        ),
      }))}
    />
  );
}

const smallTilts = ["-rotate-3", "rotate-2", "-rotate-1", "rotate-3", "-rotate-2", "rotate-1"];

/**
 * For smaller screens: the story places in their order, whatever is pinned there, plus stories pinned elsewhere;
 * and everything else with the newsletter in front.
 */
function splitNotes(notes: Note[]) {
  const all = notes.map((note, i) => ({ note, place: plan[i].place ?? Infinity }));
  const isMain = ({ note, place }: (typeof all)[number]) => place <= BOARD_STORY_PLACES || note.kind === "story";
  const stories = all.filter(isMain).sort((a, b) => a.place - b.place).map((n) => n.note);
  const others = all.filter((n) => !isMain(n)).map((n) => n.note);
  return { stories, others: [...others.filter((n) => n.kind === "newsletter"), ...others.filter((n) => n.kind !== "newsletter")] };
}

/**
 * The same notes below the hero text on smaller screens. On phones the stories are large notes to swipe through,
 * the next one peeking in from the edge, and the other notes hang below. From sm up both lists dissolve
 * (sm:contents) into one wrapped board with all notes visible at once.
 */
export function PinBoardRow({ notes }: { notes: Note[] }) {
  const { stories, others } = splitNotes(notes);
  const tilt = (i: number) => `${smallTilts[i % smallTilts.length]} ${i % 3 === 1 ? "sm:translate-y-4" : ""}`;
  return (
    <div className="mt-6 pb-10 sm:mt-14 sm:flex sm:flex-wrap sm:items-start sm:justify-center sm:gap-x-3 sm:gap-y-6 xl:hidden">
      <ul
        aria-label="Stories on the board"
        className="-mx-5 flex snap-x snap-mandatory items-start gap-5 overflow-x-auto overscroll-x-contain px-[12vw] pt-6 pb-10 [scrollbar-width:none] sm:contents [&::-webkit-scrollbar]:hidden"
      >
        {stories.map((note, i) => (
          <li key={i} className={`relative w-[76vw] shrink-0 snap-center text-left sm:w-44 ${tilt(i)} ${noteFrame}`}>
            <Pin color={pinColor(note, i)} />
            <NoteCard note={note} />
          </li>
        ))}
      </ul>
      <ul aria-label="More on the board" className="flex flex-wrap items-start justify-center gap-x-3 gap-y-6 sm:contents">
        {others.map((note, i) => (
          <li
            key={i}
            className={`relative text-left ${note.kind === "newsletter" ? "w-full sm:w-72" : "w-[calc(50%-0.75rem)] sm:w-44"} ${note.kind === "pick" ? "z-10" : ""} ${tilt(i)} ${noteFrame}`}
          >
            <Pin color={pinColor(note, i)} left={note.kind === "pick"} />
            <NoteCard note={note} />
          </li>
        ))}
      </ul>
    </div>
  );
}
