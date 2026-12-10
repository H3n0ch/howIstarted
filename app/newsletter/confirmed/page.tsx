import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "You're in", robots: { index: false } };

export default function ConfirmedPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-24 text-center">
      <p className="label text-purple-600">Subscription confirmed</p>
      <h1 className="mt-4 text-4xl font-extrabold sm:text-5xl">You&apos;re in.</h1>
      <p className="mt-5 text-lg text-purple-900/80">
        One founder story a week, straight to your inbox. The first one comes with episode one.
      </p>
      <Link href="/" className="btn-primary mt-10">Back to home</Link>
    </div>
  );
}
