import Link from "next/link";

export default function StoryNotFound() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-24 text-center">
      <p className="label text-purple-600">404</p>
      <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">This story link doesn&apos;t exist.</h1>
      <p className="mt-5 text-lg text-purple-900/80">
        Please use the exact link from your email. Haven&apos;t shared your story yet? Start here.
      </p>
      <Link href="/share-your-story" className="btn-primary mt-10">Share your story</Link>
    </div>
  );
}
