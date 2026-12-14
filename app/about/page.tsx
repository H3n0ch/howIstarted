import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import robert from "@/public/robert.jpg";
import { Faq } from "../components/Faq";
import { LaptopLife } from "../components/LaptopLife";
import { Promises } from "../components/Promises";
import { site } from "../lib/site";

export const metadata: Metadata = {
  title: "About",
  description: `Why Robert started ${site.name} and asks founders how they got their first customers.`,
};

// TODO: Robert, check every line below and swap in your own details.
const story = [
  {
    title: "I taught myself to code",
    text: "No CS degree, no bootcamp. Tutorials, broken projects and a lot of late nights.",
  },
  {
    title: "AI changed the speed",
    text: "With new AI tools I could build in days what used to take months. Suddenly shipping was not the hard part anymore.",
  },
  {
    title: "The first money",
    text: "The first payment from something I built myself felt different from any salary. Small number, huge proof.",
  },
  {
    title: "Why I ask founders",
    text: "Building is easy now. Getting the first customers is not. So I ask the people who just did it, while they still remember every detail.",
  },
];

export default function AboutPage() {
  return (
    <>
      <div className="mx-auto max-w-3xl px-5 py-16 sm:py-24">
        <p className="label text-purple-600">About the founder</p>
        <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">Hi, I&apos;m Robert.</h1>
        <div className="mt-8 flex items-center gap-5">
          <Image
            src={robert}
            alt={`Robert, founder of ${site.name}`}
            placeholder="blur"
            loading="eager"
            sizes="112px"
            className="h-28 w-28 shrink-0 rounded-full object-cover object-top ring-4 ring-lime-500"
          />
          <p className="text-lg text-purple-900/80">
            Founder of {site.name}. I talk to real people who build with AI and make money from their laptop: what they built, how
            the first customers came, and what life looks like now. Whether it makes {site.revenueLevels}, I want to hear it.
          </p>
        </div>
        <p className="mt-6 text-lg font-semibold text-purple-900">
          I build products too. I&apos;m not a journalist, I&apos;m in the same game, collecting what actually works.
        </p>

        <section className="mt-14">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Why we tell stories</h2>
          <div className="mt-5 flex flex-col gap-5 text-lg leading-relaxed text-purple-900/80">
            <p className="font-semibold text-purple-900">
              Facts don&apos;t move people. Stories do.
            </p>
            <p>
              A history book can be dry. Page after page of dates, names and numbers. But when someone tells you what really
              happened, those pages come alive. Kings make mistakes, cities rise and fall, and you keep asking: what happened
              next?
            </p>
            <p>
              Storytelling is one of the oldest ways humans pass on what they know. Long before books, people learned from each
              other by listening to how someone else made it.
            </p>
            <p>
              {site.name} works the same way. Founders give us their numbers: what they built, what it earns, where the first
              customer came from. We turn those numbers into the story behind them. So the next person reading it thinks: if they
              did it, I can too.
            </p>
            <p className="font-semibold text-purple-900">
              I believe the best stories are the ones life writes. I just ask what happened next.
            </p>
          </div>
        </section>

        <ol className="mt-14 flex flex-col gap-8 border-l-2 border-purple-600/20 pl-8">
          {story.map((s, i) => (
            <li key={s.title} className="relative">
              <span className="absolute -left-[2.6rem] flex h-6 w-6 items-center justify-center rounded-full bg-purple-600 text-xs font-bold text-white">
                {i + 1}
              </span>
              <h2 className="text-xl font-bold">{s.title}</h2>
              <p className="mt-1 text-purple-900/80">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>

      <Promises />
      <LaptopLife />
      <Faq />

      <div className="mx-auto flex max-w-3xl flex-wrap justify-center gap-3 px-5 pb-20 sm:pb-24">
        <Link href="/apply" className="btn-primary">Share your story</Link>
        {site.social.x && (
          <a href={site.social.x} target="_blank" rel="noopener noreferrer" className="btn-secondary">
            Follow on X
          </a>
        )}
      </div>
    </>
  );
}
