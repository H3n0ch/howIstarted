import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Thanks for your story",
  robots: { index: false },
};

export default function ThanksPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-24 text-center">
      <p className="label text-purple-600">Story received</p>
      <h1 className="mt-4 text-4xl font-extrabold sm:text-5xl">Thanks for sharing your story!</h1>
      <p className="mt-5 text-lg text-purple-900/80">
        Check your inbox for the link to tell your story.
      </p>
      <Link href="/" className="btn-primary mt-10">Back to home</Link>
    </div>
  );
}
