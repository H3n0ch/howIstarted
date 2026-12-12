import type { Metadata } from "next";
import Link from "next/link";
import { ApplyForm } from "../components/ApplyForm";

export const metadata: Metadata = {
  title: "Get featured. Free.",
  description:
    "Get featured on How I Started for free: a long-form story about how you got your first customers, a dofollow backlink, an optional video interview and share-ready graphics.",
};

const perks = [
  "A long-form story about how you built your product and got your first customers",
  "A dofollow backlink to your product",
  "Optional video interview plus short clips you can post anywhere",
  "Feature in our newsletter and on our socials",
  "Share-ready graphics for your launch posts",
];

export default function ApplyPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 lg:grid-cols-[1fr_1.4fr] lg:py-24">
      <div>
        <p className="label text-purple-600">Share your story</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">
          Your story shows others <span className="text-purple-600">it&apos;s possible.</span>
        </h1>
        <p className="mt-5 text-lg text-purple-900/80">
          Nothing inspires solopreneurs more than someone who already made it. We write your story and share it in our newsletter and on our socials.
        </p>
        <ul className="mt-8 flex flex-col gap-3">
          {perks.map((p) => (
            <li key={p} className="flex items-start gap-3 font-medium">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lime-500 text-sm font-bold text-purple-600">✓</span>
              {p}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-purple-900/80">
          <strong className="font-bold text-purple-900">All we ask:</strong> fill out the questionnaire honestly and share
          your story once when it goes live. <Link href="/terms" className="text-purple-600 underline">Terms</Link>
        </p>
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
