"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NewsletterForm } from "./NewsletterForm";

/** Pages that already carry a newsletter form. There the footer invites guests instead of asking twice. */
const HAS_NEWSLETTER = ["/", "/newsletter"];
const HAS_NEWSLETTER_BELOW = "/first-customer/";

export function FooterCta() {
  const pathname = usePathname();

  if (HAS_NEWSLETTER.includes(pathname) || pathname.startsWith(HAS_NEWSLETTER_BELOW)) {
    return (
      <div>
        <h2 className="text-xl font-extrabold">Built something with AI?</h2>
        <p className="mt-2 text-sm text-white/75">Fill in a short form, we write the article about how you started.</p>
        <Link href="/share-your-story" className="btn mt-5 bg-lime-500 text-purple-900 hover:bg-lime-300 focus-visible:outline-lime-500">
          Get Pinned
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-xl font-extrabold">Real founder stories in your inbox.</h2>
      <p className="mb-5 mt-2 text-sm text-white/75">What they built, how the first customers came, and the real numbers.</p>
      <NewsletterForm source="footer" dark />
    </div>
  );
}
