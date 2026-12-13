import Link from "next/link";
import Image from "next/image";
import robert from "@/public/robert.jpg";
import { NewsletterForm } from "./components/NewsletterForm";
import { PlaceCard } from "./components/PlaceCard";
import { LogoMark } from "./components/Logo";
import { ChannelLogo } from "./components/ChannelLogo";
import { StoryCard } from "./components/StoryCard";
import { Promises } from "./components/Promises";
import { VideoStories } from "./components/VideoStories";
import { PinBoardNotes, PinBoardRow, boardNotes } from "./components/PinBoard";
import { ShareYourStory } from "./stories/ShareYourStory";
import { ChannelFinder } from "./channels/ChannelFinder";
import { getChannelData } from "./lib/channel-data";
import { getPublishedPosts, type PublicPost } from "./lib/posts";
import { channels, site } from "./lib/site";

const upcoming = [
  { n: "01", channel: "Reddit" },
  { n: "02", channel: "Cold DMs" },
  { n: "03", channel: "SEO" },
];

const places = [
  { name: "Bali", note: "Canggu cafés, fast Wi-Fi, surf before work.", className: "bg-lime-300 text-purple-900 shadow-sm", video: "/places/bali.mp4" },
  { name: "Chiang Mai", note: "Co-working for under $100 a month.", className: "bg-purple-600 text-white shadow-sm", video: "/places/chiang-mai.mp4" },
  { name: "Mexico City", note: "Same time zone as US customers.", className: "bg-purple-900 text-white shadow-sm", video: "/places/mexico-city.mp4" },
  { name: "Your kitchen table", note: "Where almost every story starts.", className: "card-luxe text-purple-900" },
];

const guestSteps = [
  { title: "Apply", text: "A short form: what you built, what it earns, where the first customer came from. About 2 minutes." },
  { title: "Answer the questions", text: "Mostly clicks: price, channels, tools, what didn't work." },
  { title: "Interview with Robert", text: "A relaxed video call about how it really went." },
  { title: "Go live", text: "A video and a written story with a link to your product." },
];

const faq = [
  {
    q: "Who is this for?",
    a: "For anyone who wonders what they could build and sell from a laptop. Every story shows what someone built, how the first customers came and what it earns today.",
  },
  {
    q: "How big does a business have to be?",
    a: `We want to hear all of them, whether it's ${site.revenueLevels}. A small one shows how the start works, a big one shows how far it can go.`,
  },
  {
    q: "Do I need to know how to code?",
    a: "No. The show is about what normal people build with AI tools like Lovable, Cursor or Claude, often without a coding background.",
  },
  {
    q: "Are the numbers real?",
    a: "Founders share their real monthly revenue and how long the first customer took. Revenue is only shown when the founder agrees to make it public.",
  },
  {
    q: "Does it cost anything?",
    a: "No. Watching, reading and the newsletter are free, and so is being a guest on the show.",
  },
  {
    q: "How do I get on the show?",
    a: "Fill in the application. If your product already makes money, you get a short questionnaire and an invitation to an interview. If it doesn't make money yet, that's fine: read the stories and watch the episodes until it does.",
  },
];

function median(values: number[]) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/** Only public fields: revenue_monthly_usd is already null when the founder kept it private. */
function storyStats(posts: PublicPost[]) {
  const days = median(posts.flatMap((p) => (p.days_to_first_customer != null ? [p.days_to_first_customer] : [])));
  const mrr = median(posts.flatMap((p) => (p.revenue_monthly_usd != null ? [p.revenue_monthly_usd] : [])));
  return [
    { value: String(posts.length), label: "stories published" },
    days != null && { value: `${days} days`, label: "median time to the first paying customer" },
    mrr != null && { value: `$${mrr.toLocaleString("en-US")}`, label: "median monthly revenue (public numbers)" },
  ].filter((s): s is { value: string; label: string } => Boolean(s));
}

/** Below this many stories the numbers strip stays hidden, so thin numbers don't look weak. */
const STATS_MIN_POSTS = 5;
/** From this many stories the newest one gets the large featured card. */
const FEATURED_MIN_POSTS = 4;

export default async function Home() {
  const [posts, { stories: channelStories }] = await Promise.all([getPublishedPosts(), getChannelData()]);
  const featured = posts.length >= FEATURED_MIN_POSTS ? posts[0] : null;
  const latest = featured ? posts.slice(1, 4) : posts.slice(0, 3);
  const notes = boardNotes(posts);
  const watchLinks = [
    { label: "YouTube", href: site.social.youtube },
    { label: "X", href: site.social.x },
    { label: "LinkedIn", href: site.social.linkedin },
  ].filter((l) => l.href);
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <>
      {/* Hero */}
      {/* Pin board: dotted board, the hero text in the middle, stories pinned around it */}
      <section className="hero-board overflow-hidden bg-board">
        <div className="relative mx-auto max-w-7xl px-5 xl:min-h-[980px]">
          <PinBoardNotes notes={notes} />
        <div className="relative mx-auto flex max-w-2xl flex-col items-center pt-16 pb-10 text-center sm:pt-24">
          <p className="label text-purple-600">New show · Real people · Real numbers</p>
          <h1 className="mt-6 flex items-center gap-4 text-4xl font-extrabold leading-none tracking-tight sm:gap-5 sm:text-6xl">
            <LogoMark className="h-11 w-11 shrink-0 sm:h-20 sm:w-20" />
            How I Started
          </h1>
          <p className="mt-5 text-xl font-extrabold text-purple-600 sm:text-3xl">
            A laptop, new tech, <span className="whitespace-nowrap rounded-[0.2em] bg-lime-500 px-[0.22em] pt-[0.02em] pb-[0.08em] text-purple-900">real income.</span>
          </p>
          <p className="mt-4 max-w-xl text-purple-900/75">
            Real people building with AI and making money from their laptop. They show what they built, how they got their first customers, and what it earns, whether that&apos;s <strong className="font-bold text-purple-900">{site.revenueLevels}</strong>.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <a
              href="#episodes"
              className="group inline-flex items-center gap-3 rounded-full bg-gradient-to-b from-purple-600 to-purple-700 py-2 pr-7 pl-2 text-base font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_1px_2px_rgb(46_8_96/0.3),0_10px_28px_-6px_rgb(74_14_143/0.55)] ring-1 ring-purple-900/40 transition duration-200 hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_2px_4px_rgb(46_8_96/0.3),0_16px_36px_-8px_rgb(74_14_143/0.65)] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600"
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-lime-500 text-purple-900 transition-transform duration-200 group-hover:scale-105">
                <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
                </svg>
              </span>
              Watch or read the stories
            </a>
            <Link
              href="/apply"
              className="group inline-flex items-center gap-2 rounded-full bg-white/70 px-7 py-3.5 text-base font-semibold text-purple-900 shadow-[0_1px_2px_rgb(46_8_96/0.12),0_8px_24px_-10px_rgb(46_8_96/0.35)] ring-1 ring-purple-900/10 backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:bg-white hover:ring-purple-600/30 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600"
            >
              Share your story
              <span aria-hidden="true" className="text-purple-600 transition-transform duration-200 group-hover:translate-x-1">→</span>
            </Link>
          </div>
        </div>
          <PinBoardRow notes={notes} />
        </div>
      </section>

      {/* Video interviews */}
      <VideoStories posts={posts} />

      {/* Promises */}
      <Promises />

      {/* Latest stories */}
      {posts.length > 0 ? (
        <section id="episodes" className="scroll-mt-20 bg-mist">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="label text-purple-600">Latest stories</p>
                <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">How they got their first customers</h2>
              </div>
              <Link href="/stories" className="font-semibold text-purple-600 hover:text-purple-700">
                All stories →
              </Link>
            </div>
            {featured && (
              <div className="mt-10">
                <StoryCard post={featured} featured heading="h3" />
              </div>
            )}
            <ul className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 ${featured ? "mt-6" : "mt-10"}`}>
              {latest.map((p) => (
                <li key={p.slug}>
                  <StoryCard post={p} heading="h3" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : (
        /* No stories yet: episode placeholders */
        <section id="episodes" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="label text-purple-600">Latest stories</p>
              <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">First episodes are being recorded</h2>
            </div>
            <Link href="/newsletter" className="font-semibold text-purple-600 hover:text-purple-700">
              Get them first →
            </Link>
          </div>
          <p className="mt-3 max-w-2xl text-purple-900/75">
            Every episode comes twice: as a video, and as a written story with the numbers, the first DM and a
            playbook you can try tomorrow.
          </p>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {upcoming.map((e) => (
              <article key={e.n} className="card-luxe flex flex-col overflow-hidden rounded-3xl">
                <div className="relative flex aspect-video flex-col justify-between bg-lime-500 p-5">
                  <span className="label text-purple-900/70">Episode {e.n}</span>
                  <span className="text-4xl font-extrabold text-purple-600">$?K<span className="text-xl">/month</span></span>
                  <span className="absolute right-5 bottom-5 flex h-11 w-11 items-center justify-center rounded-full bg-purple-900 text-white" aria-hidden="true">
                    <svg viewBox="0 0 16 16" className="ml-0.5 h-4 w-4" fill="currentColor"><path d="M4 2.5v11l9.5-5.5z" /></svg>
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-4 p-5">
                  <div>
                    <span className="rounded-full bg-purple-600/10 px-3 py-1 text-xs font-semibold text-purple-600">{e.channel}</span>
                    <h3 className="mt-3 text-lg leading-snug font-bold">How a founder got to $?K/month with {e.channel}</h3>
                  </div>
                  <div className="mt-auto flex items-center gap-4 border-t border-purple-900/10 pt-4 text-sm font-semibold text-purple-900/70">
                    <span className="flex items-center gap-1.5">
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true"><path d="M4 2.5v11l9.5-5.5z" /></svg>
                      Watch
                    </span>
                    <span className="flex items-center gap-1.5">
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 3.5h10M3 8h10M3 12.5h6" /></svg>
                      Read
                    </span>
                    <span className="ml-auto text-xs font-medium text-purple-900/50">Recording now</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Numbers strip */}
      {posts.length >= STATS_MIN_POSTS && (
        <section className="mx-auto max-w-6xl px-5 pt-16">
          <dl className="card-luxe grid divide-y divide-lime-500/30 rounded-3xl sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {storyStats(posts).map((s) => (
              <div key={s.label} className="flex flex-col-reverse px-6 py-6 sm:px-8">
                <dt className="mt-1 text-sm text-purple-900/70">{s.label}</dt>
                <dd className="text-3xl font-extrabold tracking-tight text-purple-600">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Laptop life */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <p className="label text-purple-600">Laptop life</p>
        <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">The office is wherever the laptop is</h2>
        <p className="mt-3 max-w-2xl text-purple-900/75">
          A business that runs from a laptop goes where you go. Some guests work from Bali, Thailand or Mexico. Most
          started at home, next to a day job.
        </p>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {places.map((p) => (
            <PlaceCard key={p.name} {...p} />
          ))}
        </ul>
      </section>

      {/* Browse by channel */}
      <section className="mx-auto max-w-6xl px-5 pb-16">
        <p className="label text-purple-600">Browse by channel</p>
        <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">What channels work for your kind of product</h2>
        {channelStories.length > 0 ? (
          <>
            <p className="mt-3 max-w-2xl text-purple-900/75">
              Where the first customers came from, counted from the stories on this site.
            </p>
            <div className="mt-8">
              <ChannelFinder stories={channelStories} />
            </div>
            <Link href="/channels" className="mt-6 inline-block font-semibold text-purple-600 hover:text-purple-700">
              See all channel data →
            </Link>
          </>
        ) : (
          <>
            <p className="mt-3 max-w-2xl text-purple-900/75">Where the first customers came from.</p>
            <div className="mt-6 flex flex-wrap items-center gap-6">
              {channels.map((c, i) => (
                <ChannelLogo key={c} channel={c} index={i} />
              ))}
            </div>
          </>
        )}
      </section>

      {/* Where to watch */}
      <section className="mx-auto max-w-6xl px-5 pb-16">
        <div className="flex flex-col gap-6 rounded-3xl bg-lime-300 p-8 sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <p className="label text-purple-600">Where to watch</p>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">Every story as a video and an article</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            {!site.social.youtube && (
              <span className="rounded-full border border-purple-900/20 px-5 py-3 text-sm font-semibold text-purple-900/60">
                YouTube · launching soon
              </span>
            )}
            {watchLinks.map((l) => (
              <a
                key={l.label}
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-purple-900 px-5 py-3 text-sm font-semibold text-white hover:bg-purple-700"
              >
                {l.label}
              </a>
            ))}
            <Link href="/stories" className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-purple-900 hover:bg-white/80">
              Read the stories
            </Link>
          </div>
        </div>
      </section>

      {/* Share your story */}
      <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-16 md:grid-cols-2 md:items-center">
        <ShareYourStory />
        <div>
          <p className="label text-purple-600">How it works for guests</p>
          <ol className="mt-4 flex flex-col gap-5">
            {guestSteps.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lime-300 font-extrabold text-purple-900">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-bold">{step.title}</h3>
                  <p className="text-purple-900/75">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Newsletter */}
      <section className="bg-purple-900 text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-2">
          <div>
            <p className="label text-lime-500">Newsletter</p>
            <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">One founder story a week.</h2>
            <p className="mt-3 text-white/75">How they got their first customers. Five minutes to read, one thing to try.</p>
          </div>
          <NewsletterForm source="home" dark />
        </div>
      </section>

      {/* Host */}
      <section className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
        <div className="flex flex-col gap-5 rounded-3xl card-plain p-6 sm:flex-row sm:items-center sm:gap-8 sm:p-8">
          <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl sm:h-44 sm:w-44">
            <Image
              src={robert}
              alt="Robert, host of How I Started"
              placeholder="blur"
              fill
              sizes="(min-width: 640px) 176px, 112px"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col">
            <p className="label text-purple-600">Your host</p>
            <h2 className="mt-2 text-xl leading-tight font-extrabold text-balance">
              Hi, I&apos;m Robert, the founder of How I Started.
            </h2>
            <p className="mt-2 leading-relaxed font-medium text-pretty">
              I believe a lot more people could live from something they built themselves.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-pretty text-purple-900/75">
              It has never been more possible than today, with AI and a laptop. It just helps to see someone else do it first.
              So I sit down with people who did, and ask how it really started: the idea, the first customer, and the parts that
              didn&apos;t work.
            </p>
            <Link href="/about" className="group mt-4 inline-flex items-center gap-2 self-start text-sm font-semibold text-purple-600 hover:text-purple-700">
              More about me
              <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ: centered, one card per question. The whole row is clickable, the first answer starts open. */}
      <section className="mx-auto max-w-3xl px-5 pb-20 sm:pb-24">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
        />
        <div className="text-center">
          <p className="label text-purple-600">FAQ</p>
          <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">Questions</h2>
        </div>
        <div className="mt-8 flex flex-col gap-3">
          {faq.map((f, i) => (
            <details
              key={f.q}
              open={i === 0}
              className="group card-plain rounded-2xl [interpolate-size:allow-keywords] details-content:h-0 details-content:overflow-clip open:details-content:h-auto motion-safe:details-content:transition-[height,content-visibility] motion-safe:details-content:transition-discrete motion-safe:details-content:duration-300"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-2xl px-5 py-4 text-lg sm:px-6 leading-snug font-bold transition-colors hover:text-purple-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 [&::-webkit-details-marker]:hidden">
                {f.q}
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mist text-purple-600 transition duration-300 group-open:rotate-45 group-open:bg-lime-300 group-open:text-purple-900"
                  aria-hidden="true"
                >
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M8 2.5v11M2.5 8h11" />
                  </svg>
                </span>
              </summary>
              <p className="px-5 pr-14 pb-5 leading-relaxed sm:pl-6 sm:pr-20 text-pretty text-purple-900/75">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
