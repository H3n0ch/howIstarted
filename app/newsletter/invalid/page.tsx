import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Link expired", robots: { index: false } };

export default function InvalidPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-24 text-center">
      <p className="label text-purple-600">Hmm</p>
      <h1 className="mt-4 text-4xl font-extrabold sm:text-5xl">This link doesn&apos;t work anymore.</h1>
      <p className="mt-5 text-lg text-purple-900/80">
        Maybe you already confirmed. If not, just sign up again and use the newest email.
      </p>
      <Link href="/newsletter" className="btn-primary mt-10">Sign up again</Link>
    </div>
  );
}
