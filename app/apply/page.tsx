import type { Metadata } from "next";
import { ApplyForm } from "../components/ApplyForm";

export const metadata: Metadata = {
  title: "Apply as a guest",
  description:
    "How did you get your first customers? You get the full episode, ready-to-post clips and links to your product.",
};

const perks = [
  "The full episode on YouTube",
  "Ready-to-post clips for X and LinkedIn",
  "An article with links to your product",
];

export default function ApplyPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 lg:grid-cols-[1fr_1.4fr] lg:py-24">
      <div>
        <p className="label text-purple-600">Share your story</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">
          How did you get your first customers?
        </h1>
        <p className="mt-5 text-lg text-purple-900/80">
          You built something people pay for, and the way you got there still works today. That&apos;s exactly the story we want.
        </p>
        <ul className="mt-8 flex flex-col gap-3">
          {perks.map((p) => (
            <li key={p} className="flex items-center gap-3 font-medium">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-lime-500 text-sm font-bold text-purple-600">✓</span>
              {p}
            </li>
          ))}
        </ul>
        <div className="mt-8 rounded-2xl bg-lime-300 p-5 text-sm">
          <p className="font-semibold">Good fit</p>
          <p className="mt-1 text-purple-900/80">
            Around <strong className="font-bold text-purple-900">$2K to $10K a month</strong>, built with tools and channels that work right now, and you remember the details:
            the post, the DM, the first payment.
          </p>
        </div>
      </div>
      <ApplyForm />
    </div>
  );
}
