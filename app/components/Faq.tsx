import { site } from "../lib/site";

const faq = [
  {
    q: "Who is this for?",
    a: "For anyone who wonders what they could build and sell from a laptop. Every story shows what someone built, how the first customers came and what it earns today.",
  },
  {
    q: "How big does a business have to be?",
    a: `We want to hear all of them, whether it's ${site.revenueLevels}. A small one shows how the start works, a big one shows how far it can go.`,
  },
  {
    q: "Do I need to know how to code?",
    a: "No. The show is about what normal people build with AI tools like Lovable, Cursor or Claude, often without a coding background.",
  },
  {
    q: "Are the numbers real?",
    a: "Founders share their real monthly revenue and how long the first customer took. Revenue is only shown when the founder agrees to make it public.",
  },
  {
    q: "Does it cost anything?",
    a: "No. Watching, reading and the newsletter are free, and so is being a guest on the show.",
  },
  {
    q: "How do I get on the show?",
    a: "Share your story with the short form. If your product already makes money, you get a short questionnaire and an invitation to an interview. If it doesn't make money yet, that's fine: read the stories and watch the episodes until it does.",
  },
];

/** Centered, one card per question. The whole row is clickable, the first answer starts open. */
export function Faq() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <section className="mx-auto max-w-3xl px-5 pb-20 sm:pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="text-center">
        <p className="label text-purple-600">FAQ</p>
        <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">Questions</h2>
      </div>
      <div className="mt-8 flex flex-col gap-3">
        {faq.map((f, i) => (
          <details
            key={f.q}
            open={i === 0}
            className="group card-plain rounded-2xl [interpolate-size:allow-keywords] details-content:h-0 details-content:overflow-clip open:details-content:h-auto motion-safe:details-content:transition-[height,content-visibility] motion-safe:details-content:transition-discrete motion-safe:details-content:duration-300"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-2xl px-5 py-4 text-lg sm:px-6 leading-snug font-bold transition-colors hover:text-purple-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 [&::-webkit-details-marker]:hidden">
              {f.q}
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mist text-purple-600 transition duration-300 group-open:rotate-45 group-open:bg-lime-300 group-open:text-purple-900"
                aria-hidden="true"
              >
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M8 2.5v11M2.5 8h11" />
                </svg>
              </span>
            </summary>
            <p className="px-5 pr-14 pb-5 leading-relaxed sm:pl-6 sm:pr-20 text-pretty text-purple-900/75">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
