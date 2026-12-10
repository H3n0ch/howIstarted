import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy policy", robots: { index: false } };

// TODO: have this checked before launch, and update it when analytics or the YouTube embed go live.
export default function PrivacyPage() {
  return (
    <div className="prose-legal mx-auto max-w-3xl px-5 py-16 sm:py-24">
      <h1 className="text-4xl font-extrabold">Privacy policy</h1>
      <p className="mt-2 text-sm">Last updated: December 2026</p>

      <h2>Who is responsible</h2>
      <p>
        The controller under the GDPR is the provider named in the <Link href="/imprint">imprint</Link>.
      </p>

      <h2>Visiting the site</h2>
      <p>
        The site is hosted by Vercel Inc. When you open a page, the server processes technical data such as
        your IP address, browser and time of access to deliver the page and keep it secure (Art. 6 (1) (f)
        GDPR). Fonts are served from our own server, no data goes to Google. We set no tracking cookies.
      </p>

      <h2>Guest applications</h2>
      <p>
        When you apply as a guest we store your name, email, product, link, revenue, social handle and your
        answer about your first customers. We use this only to review your application and prepare a possible
        episode (Art. 6 (1) (a) and (b) GDPR). Data is stored with Supabase (database) and confirmation emails
        are sent through Resend. Applications that don&apos;t lead to an episode are deleted after 12 months.
      </p>

      <h2>Newsletter</h2>
      <p>
        If you subscribe we store your email and when you signed up. You get a confirmation email first and
        only receive the newsletter after clicking the link (double opt-in, Art. 6 (1) (a) GDPR). You can
        unsubscribe at any time with the link in every issue or by emailing us.
      </p>

      <h2>Service providers</h2>
      <ul>
        <li>Vercel Inc., hosting</li>
        <li>Supabase Inc., database</li>
        <li>Resend Inc., email delivery</li>
      </ul>
      <p>
        Some of these providers are based in the USA. Transfers rely on the EU-US Data Privacy Framework or
        standard contractual clauses.
      </p>

      <h2>Your rights</h2>
      <p>
        You have the right to access, correct, delete and restrict processing of your data, to data
        portability, to object, and to withdraw consent at any time. You can also complain to a data protection
        supervisory authority. Just email us to use any of these rights.
      </p>
    </div>
  );
}
