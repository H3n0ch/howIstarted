import type { Metadata } from "next";
import Link from "next/link";
import { ApplyForm } from "../components/ApplyForm";
import { site } from "../lib/site";
import { GuestSteps } from "./GuestSteps";

export const metadata: Metadata = {
  title: "Get featured. Free.",
  // /apply shows this page too
  alternates: { canonical: "/share-your-story" },
  description:
    `Get featured on ${site.name} for free: a long-form story about how you got your first customers, a dofollow backlink, an optional video interview and share-ready graphics.`,
};

/** Each perk leads with what the founder gains, then says how. Only promise what we control, never traffic or sales. */
const perks = [
  {
    title: "More people discover your product",
    text: "Your story goes out in our newsletter and on our socials, with a link to what you built.",
  },
  {
    title: "A backlink that counts for SEO",
    text: "A dofollow link from your story to your product. Google can count it when ranking your site.",
  },
  {
    title: "An article you don't have to write",
    text: "We turn your answers into a long-form story in your voice. You see it first and have 7 days to ask for changes.",
  },
  {
    title: "Content for your own channels",
    text: "Share-ready graphics, plus short clips you can post anywhere if you do the optional video interview.",
  },
];

export default function ShareYourStoryPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 lg:grid-cols-[1fr_1.4fr] lg:py-24">
      <div>
        <p className="label text-purple-600">Share your story</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">
          Your story shows others <span className="text-purple-600">it&apos;s possible.</span>
        </h1>
        <p className="mt-5 text-lg text-purple-900/80">
          You answer a few questions, we write the article and put your product in front of people who want to build
          something too. It&apos;s free.
        </p>
        <h2 className="mt-8 text-xl font-bold">What you get when we feature you</h2>
        <ul className="mt-4 flex flex-col gap-5">
          {perks.map((p) => (
            <li key={p.title} className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lime-500 text-sm font-bold text-purple-600">✓</span>
              <div>
                <p className="font-bold">{p.title}</p>
                <p className="mt-0.5 text-purple-900/80">{p.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <h2 className="mt-8 text-xl font-bold">How it works</h2>
        <GuestSteps />
        <h2 className="mt-8 text-xl font-bold">What we ask</h2>
        <p className="mt-2 text-purple-900/80">
          About 2 minutes for the basics and 12 minutes for the questionnaire. Share your story once when it
          goes live. You decide whether your revenue is shown. <Link href="/terms" className="text-purple-600 underline">Terms</Link>
        </p>
        <div className="mt-8 rounded-2xl bg-lime-300 p-5 text-sm">
          <p className="font-semibold">Good fit</p>
          <p className="mt-1 text-purple-900/80">
            Whether you make <strong className="font-bold text-purple-900">{site.revenueLevels}</strong>, we want to hear how you got there. Built with tools
            and channels that work right now, and you remember the details: the post, the DM, the first payment.
          </p>
        </div>
      </div>
      <ApplyForm />
    </div>
  );
}
