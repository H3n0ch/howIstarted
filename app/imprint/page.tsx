import type { Metadata } from "next";

export const metadata: Metadata = { title: "Imprint", robots: { index: false } };

// TODO: fill in the real details before launch. Required by § 5 DDG.
export default function ImprintPage() {
  return (
    <div className="prose-legal mx-auto max-w-3xl px-5 py-16 sm:py-24">
      <h1 className="text-4xl font-extrabold">Imprint</h1>
      <p className="mt-2 text-sm">Impressum, information according to § 5 DDG</p>

      <h2>Provider</h2>
      <p>
        [Full name]
        <br />
        [Street and number]
        <br />
        [Postcode and city]
        <br />
        [Country]
      </p>

      <h2>Contact</h2>
      <p>
        Email: [hello@pinnedstory.com]
      </p>

      <h2>VAT ID</h2>
      <p>[VAT ID according to § 27a UStG, if you have one. Otherwise delete this section.]</p>

      <h2>Responsible for content</h2>
      <p>According to § 18 (2) MStV: [Full name, address as above]</p>

      <h2>EU dispute resolution</h2>
      <p>
        We are not willing or obliged to take part in dispute resolution proceedings before a consumer
        arbitration board.
      </p>
    </div>
  );
}
