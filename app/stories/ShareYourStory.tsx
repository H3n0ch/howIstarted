import Link from "next/link";
import { site } from "../lib/site";

/** Under every story: each article brings in the next submission. */
export function ShareYourStory({ className = "" }: { className?: string }) {
  return (
    <aside className={`rounded-3xl bg-purple-600 p-8 text-white sm:p-10 ${className}`}>
      <p className="label text-lime-300">Share your story</p>
      <h2 className="mt-3 text-3xl font-extrabold leading-tight">How did you get your first customers?</h2>
      <p className="mt-3 max-w-xl text-white/80">
        Whether you make {site.revenueLevels}, we want to hear it. Fill in a short form, we write the article. You get a full feature and a link to your product.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/share-your-story" className="rounded-full bg-lime-300 px-7 py-3.5 font-bold text-purple-900 hover:bg-lime-500">
          Share yours →
        </Link>
        <a href={`mailto:${site.email}`} className="rounded-full border-2 border-white/40 px-7 py-3 font-bold text-white hover:border-white">
          Contact us
        </a>
      </div>
      {/* Written out too, for people whose browser has no mail app behind the button. */}
      <p className="mt-4 text-sm text-white/80">Questions first? Write to {site.email}</p>
    </aside>
  );
}
