import type { Metadata } from "next";
import { requireAdmin } from "../../../lib/admin";
import { getPublishedPosts } from "../../../lib/posts";
import { ModalPreview } from "./ModalPreview";

// The signup modal is built but not shown anywhere on the site yet. This page is the only place to see it.

export const metadata: Metadata = { title: "Signup modal (preview)", robots: { index: false, follow: false } };

export default async function SignupModalPreviewPage() {
  await requireAdmin();
  const photos = (await getPublishedPosts().catch(() => []))
    .flatMap((p) => (p.founder_photo ? [p.founder_photo] : []));
  return (
    <div className="max-w-xl">
      <h1 className="text-3xl font-extrabold">Signup modal</h1>
      <p className="mt-3 text-purple-900/75">
        Preview only: the modal is not shown anywhere on the site yet. When and where it opens is still to be decided.
        Signups from here are stored with the source &quot;modal:preview&quot;.
      </p>
      <ModalPreview photos={photos} />
    </div>
  );
}
