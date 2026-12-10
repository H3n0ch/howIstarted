import Link from "next/link";
import { STORY_THANKS } from "./questions";

export function StoryThanks() {
  return (
    <div className="rounded-3xl bg-white p-8 text-center shadow-sm sm:p-12">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-lime-500 text-2xl font-bold text-purple-600">
        ✓
      </span>
      <p className="label mt-6 text-purple-600">Story received</p>
      <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{STORY_THANKS}</h1>
      <Link href="/" className="btn-secondary mt-10">Back to home</Link>
    </div>
  );
}
