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
            Founder of {site.name}. I talk to real people who build with AI and turn it into a living: what they built, how the
            first customers found them, and what life looks like now. Big or small, I want to hear how it started.
          </p>
        </div>
        <p className="mt-6 text-lg font-semibold text-purple-900">
          I build products too. I&apos;m not a journalist, I&apos;m in the same game, collecting what actually works.
        </p>

        <section className="mt-14">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Why we tell stories</h2>
          <div className="mt-5 flex flex-col gap-5 text-lg leading-relaxed text-purple-900/80">
            <p>
              Storytelling is one of the oldest ways humans pass on what they know. People have always learned by sharing and
              listening to how someone else made it.
            </p>
            <p className="font-semibold text-purple-900">Every story opens a door.</p>
            <p>
              When you hear how someone else got there, you start seeing paths you didn&apos;t know existed. A channel you never
              tried. A niche you overlooked. A first customer who came from somewhere unexpected.
            </p>
            <p>
              That&apos;s what {site.name} is for. Founders tell us how they started, what they tried, what went wrong and what
              finally worked. We write it down so the next person reading it thinks: if they did it, I can too.
            </p>
            <p className="font-semibold text-purple-900">
              I believe the best stories are the ones life writes.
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
        <Link href="/share-your-story" className="btn-primary">Get Pinned</Link>
        {site.social.x && (
          <a href={site.social.x} target="_blank" rel="noopener noreferrer" className="btn-secondary">
            Follow on X
          </a>
        )}
      </div>
    </>
  );
}
