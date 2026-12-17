import type { Metadata } from "next";
import Link from "next/link";
import { ConsentButton } from "./ConsentButton";

export const metadata: Metadata = { title: "Privacy policy", robots: { index: false } };

// TODO: have this checked before launch.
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
        The site is hosted by Netlify Inc. When you open a page, the server processes technical data such as
        your IP address, browser and time of access to deliver the page and keep it secure (Art. 6 (1) (f)
        GDPR). Fonts are served from our own server, no data goes to Google. Tracking cookies are only set if you agree to
        Google Analytics, see below.
      </p>

      <h2 id="analytics">Google Analytics</h2>
      <p>
        If you click &quot;Accept&quot; in the cookie banner, we use Google Analytics 4 (Google Ireland Ltd.) to see how
        visitors use the site, for example which stories are read, how far (25, 50, 75 or 100 percent of a story) and
        where visitors come from. Google Analytics sets
        cookies and processes data such as shortened IP addresses, device and browser information and the pages you
        visit. Data may be transferred to Google LLC in the USA. The legal basis is your consent (Art. 6 (1) (a) GDPR,
        &sect; 25 (1) TDDDG). Without your consent Google Analytics is not loaded. You can withdraw your consent at any
        time: <ConsentButton />.
      </p>

      <h2>Guest stories</h2>
      <p>
        When you send us your story we store your name, email, product, link, revenue, social handle and your
        answer about your first customers. We use this to review your story and prepare a possible
        episode (Art. 6 (1) (a) and (b) GDPR), and your email address also for our newsletter, see below. Data is stored with Supabase (database) and confirmation emails
        are sent through Resend. Stories that don&apos;t lead to an episode are deleted after 12 months.
      </p>
      <p>
        If you upload a photo of yourself, your workplace or your product, or pictures for parts of your story, they are
        stored with Supabase and shown with your published story. Your revenue screenshot stays private and is only used to verify your numbers.
      </p>

      <h2>Story questionnaire</h2>
      <p>
        If you fill out the questionnaire we store your answers, uploads and the permissions you gave. We use
        them to write and publish your story under the license in our <Link href="/terms">terms</Link> (Art. 6
        (1) (a) and (b) GDPR). We may also show your answers and figures, with your name and product, in a searchable
        database of founder stories that readers may pay for. If you ask us to take down your story, we remove you
        from the database too.
      </p>
      <p>
        We also analyze the figures across all stories, for example typical prices or the channels that bring first
        customers, and publish the aggregated, anonymized results. If you keep your revenue private, it is never
        shown with your name or product, only as part of such totals. Your email address and your proof screenshots
        are never shown or sold.
      </p>

      <h2>Videos</h2>
      <p>
        Some stories include a video interview hosted on YouTube (Google Ireland Ltd.). We embed it in
        YouTube&apos;s privacy-enhanced mode (youtube-nocookie.com): when you only open the page, YouTube sets
        no cookies. Once you press play, YouTube receives data such as your IP address and may set cookies; see
        Google&apos;s privacy policy. We use the embed to show the interview with the story (Art. 6 (1) (f) GDPR).
      </p>

      <h2>Newsletter</h2>
      <p>
        If you subscribe with the newsletter form we store your email and when you signed up. You get a confirmation
        email first and only receive the newsletter after clicking the link (double opt-in, Art. 6 (1) (a) GDPR).
      </p>
      <p>
        When you send us your story, we add your email address to the newsletter right away,
        without a separate confirmation email.
      </p>
      <p>
        If you click &quot;Continue with Google&quot;, Google (Google Ireland Ltd.) confirms your email address to us
        and we add it to the newsletter right away, without a separate confirmation email, because Google has already
        confirmed the address. We receive and store only your email address and when you signed up, no other data from
        your Google account, and we create no account for you. Google&apos;s button is loaded only from the newsletter
        form; Google processes the sign-in under its own privacy policy. The legal basis is your consent by clicking the
        button (Art. 6 (1) (a) GDPR).
      </p>
      <p>
        On story pages a signup window may open once you have read part of the story. You can always close it. So that
        it does not keep coming back, your browser remembers (in its local storage, not as a cookie, and never sent to
        us) whether you signed up and when you last closed it.
      </p>
      <p>
        As proof that you signed up, we store with your email the wording you agreed to, the IP address you signed up
        from and, for the newsletter form, the IP address from which you clicked the confirmation link (Art. 6 (1) (c)
        and (f) GDPR). Confirmed subscribers are also stored as contacts with Resend, which sends the newsletter.
      </p>
      <p>
        Whichever way you signed up, you can unsubscribe at any time with the link in every issue or by emailing us.
      </p>

      <h2>Service providers</h2>
      <ul>
        <li>Netlify Inc., hosting</li>
        <li>Supabase Inc., database</li>
        <li>Resend Inc., email delivery</li>
        <li>Google Ireland Ltd. (YouTube), video interviews</li>
        <li>Google Ireland Ltd. (Google Analytics), visitor statistics, only with your consent</li>
        <li>Google Ireland Ltd. (Sign in with Google), signing up for the newsletter with one click</li>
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
