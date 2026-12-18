import type { Metadata } from "next";
import { NewsletterForm } from "../components/NewsletterForm";
import { site } from "../lib/site";

export const metadata: Metadata = {
  title: "Newsletter",
  description: "Real founder stories in your inbox. How they got their first customers, with real numbers.",
};

export default function NewsletterPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-16 sm:py-24">
      <p className="label text-purple-600">Newsletter</p>
      <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">Real founder stories in your inbox.</h1>
      <p className="mt-4 text-lg text-purple-900/80">
        How they got their first customers, whether they make {site.revenueLevels} today. The channel, the numbers and one
        thing you can try tomorrow.
      </p>
      <div className="mt-8 rounded-3xl bg-lime-300 p-6 sm:p-8">
        <NewsletterForm source="newsletter" />
      </div>

      <h2 className="mt-16 text-2xl font-extrabold">Past issues</h2>
      <p className="mt-3 text-purple-900/70">
        The first issue goes out with the first episode. Subscribe now and you get it the day it drops.
      </p>
    </div>
  );
}
