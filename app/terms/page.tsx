import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Terms", robots: { index: false } };

// TODO: have this checked by a lawyer before launch. Sections 1 and 2 must match PROOF_STEP.consentLabel in app/story/questions.ts.
export default function TermsPage() {
  return (
    <div className="prose-legal mx-auto max-w-3xl px-5 py-16 sm:py-24">
      <h1 className="text-4xl font-extrabold">Terms</h1>
      <p className="mt-2 text-sm">Last updated: December 2026</p>

      <h2>1. The feature</h2>
      <p>
        Being featured on Pinned is free. We write a long-form story about how you built your product and
        got your first customers. It is told in your voice, in the first person, based on your answers. We
        email you the text before it goes live and you have 7 days to ask for changes. If we don&apos;t hear from you
        within those 7 days, we may publish it as sent. We link to your product and may share the story in our newsletter,
        on our socials and, if you agree to an interview, as a video with short clips. In return we ask you to answer the
        questionnaire and to share your story once when it goes live. We decide what we publish and
        when; filling out the questionnaire does not guarantee a feature.
      </p>
      <p>
        When you send us your story, we add your email address to our newsletter: one founder story a week. You can unsubscribe at
        any time, and it has no effect on your story.
      </p>

      <h2>2. License to your content</h2>
      <p>
        When you submit the questionnaire you grant Pinned a non-exclusive, worldwide, perpetual,
        royalty-free license to publish, edit, translate and reuse your answers, figures, quotes, images, video
        and audio in any media, including commercial use. This includes showing them with your name and product in
        a searchable database that readers may pay for, and aggregated, anonymized analysis. You keep all rights to
        your content and can use it however you like.
      </p>
      <p>
        Revenue you keep private, your email address and your proof screenshots are never shown, neither in the
        story nor in the database. We may quote the text of the post or message that got your first customer.
      </p>
      <p>
        You confirm that the figures you share are accurate to your knowledge, and that you have the right to
        share the images and material you upload.
      </p>

      <h2>3. Revenue</h2>
      <p>
        You choose whether your monthly revenue is shown in your story. If you keep it private we never publish
        it with your name or product. It is only used to verify your story and as part of aggregated, anonymized
        figures across all stories.
      </p>

      <h2>4. Corrections and removal</h2>
      <p>
        If something in your published story is wrong, email us and we fix it. You can ask us to take down your
        story at any time, and we then remove you from the database too. Aggregated figures that no longer
        identify you, and content already shared by others, may remain.
      </p>

      <h2>5. Personal data</h2>
      <p>
        How we handle your personal data is described in the <Link href="/privacy">privacy policy</Link>. The
        provider is named in the <Link href="/imprint">imprint</Link>.
      </p>
    </div>
  );
}
