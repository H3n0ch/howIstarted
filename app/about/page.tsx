import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import robert from "@/public/robert.jpg";
import { site } from "../lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "Why Robert started How I Started and asks founders how they got their first customers.",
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
    <div className="mx-auto max-w-3xl px-5 py-16 sm:py-24">
      <p className="label text-purple-600">About the host</p>
      <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">Hi, I&apos;m Robert.</h1>
      <div className="mt-8 flex items-center gap-5">
        <Image
          src={robert}
          alt="Robert, host of How I Started"
          placeholder="blur"
          loading="eager"
          sizes="112px"
          className="h-28 w-28 shrink-0 rounded-full object-cover object-top ring-4 ring-lime-500"
        />
        <p className="text-lg text-purple-900/80">
          Host of How I Started. I talk to real people who build with AI and make money from their laptop: what they built, how
          the first customers came, and what life looks like now.
        </p>
      </div>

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

      <div className="mt-14 flex flex-wrap gap-3">
        <Link href="/apply" className="btn-primary">Share your story</Link>
        {site.social.x && (
          <a href={site.social.x} target="_blank" rel="noopener noreferrer" className="btn-secondary">
            Follow on X
          </a>
        )}
      </div>
    </div>
  );
}
