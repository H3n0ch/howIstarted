import Link from "next/link";
import Image from "next/image";
import robert from "@/public/robert.jpg";
import { NewsletterForm } from "./components/NewsletterForm";
import { LogoMark } from "./components/Logo";
import { channels } from "./lib/site";

const promises = [
  { title: "First customers", text: "Not the big exit. The first post, the first DM, the first $100." },
  { title: "Real numbers", text: "Revenue per month, days to first customer, team size. On screen." },
  { title: "Built with AI", text: "Solo founders who ship fast with new tools, often from just a laptop." },
];

const upcoming = [
  { n: "01", channel: "Reddit" },
  { n: "02", channel: "Cold DMs" },
  { n: "03", channel: "SEO" },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="bg-[radial-gradient(ellipse_at_50%_45%,#E4F9A8_0%,#D2F76E_40%,#C2EC4C_100%)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center px-5 pt-20 pb-24 text-center sm:pt-28 sm:pb-32">
          <p className="label text-purple-600">New show · Real founders · Real numbers</p>
          <h1 className="mt-6 flex items-center gap-4 text-5xl font-extrabold leading-none tracking-tight sm:gap-6 sm:text-8xl">
            <LogoMark className="h-14 w-14 shrink-0 sm:h-24 sm:w-24" />
            How I Started
          </h1>
          <p className="mt-6 text-2xl font-extrabold text-purple-600 sm:text-4xl">
            A laptop, new tech, real income.
          </p>
          <p className="mt-4 max-w-xl text-purple-900/75">
            Founders who just hit <strong className="font-bold text-purple-900">$2K to $10K a month</strong> show exactly how they got their first customers. What works now, not ten years ago.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <a href="#episodes" className="btn-primary px-7 py-3.5 text-base">Watch or read the stories</a>
            <Link href="/apply" className="btn-secondary px-7 py-3.5 text-base">Share your story</Link>
          </div>
        </div>
      </section>

      {/* Promise strip */}
      <section className="border-y border-purple-900/10 bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-3">
          {promises.map((p, i) => (
            <div key={p.title}>
              <span className="label text-purple-600">0{i + 1}</span>
              <h2 className="mt-2 text-xl font-bold">{p.title}</h2>
              <p className="mt-1 text-purple-900/75">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Latest episodes */}
      <section id="episodes" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label text-purple-600">Latest stories</p>
            <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">First episodes are being recorded</h2>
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
            <article key={e.n} className="flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm">
              <div className="relative flex aspect-video flex-col justify-between bg-lime-500 p-5">
                <span className="label text-purple-900/70">Episode {e.n}</span>
                <span className="text-5xl font-extrabold text-purple-600">$?K<span className="text-2xl">/month</span></span>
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

      {/* Browse by channel */}
      <section className="mx-auto max-w-6xl px-5 pb-20">
        <p className="label text-purple-600">Browse by channel</p>
        <h2 className="mt-2 text-2xl font-extrabold">Where the first customers came from</h2>
        <div className="mt-6 flex flex-wrap gap-3">
          {channels.map((c) => (
            <span key={c} className="rounded-full border-2 border-purple-900/15 bg-white px-5 py-2 font-semibold">
              {c}
            </span>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="bg-purple-900 text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-2">
          <div>
            <p className="label text-lime-500">Newsletter</p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">One founder story a week.</h2>
            <p className="mt-3 text-white/75">How they got their first customers. Five minutes to read, one thing to try.</p>
          </div>
          <NewsletterForm source="home" dark />
        </div>
      </section>

      {/* Host */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="flex flex-col items-start gap-6 rounded-3xl bg-white p-8 shadow-sm sm:flex-row sm:items-center">
          <Image
            src={robert}
            alt="Robert, host of How I Started"
            placeholder="blur"
            sizes="96px"
            className="h-24 w-24 shrink-0 rounded-full object-cover object-top ring-4 ring-lime-500"
          />
          <div>
            <p className="label text-purple-600">Your host</p>
            <p className="mt-2 text-lg font-medium">
              I&apos;m Robert, a self-taught developer. AI made building fast. Finding customers is still hard.
              So I interview founders about how they made it and how they found their customers: what works and what doesn&apos;t.
            </p>
            <Link href="/about" className="mt-3 inline-block font-semibold text-purple-600 hover:text-purple-700">
              More about me →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
