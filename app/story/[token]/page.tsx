import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getStoryByToken, hasOpenFollowUps, openFollowUps, publicImageUrl, shownSectionImages } from "../../lib/story";
import { FollowUpForm } from "../FollowUpForm";
import { TOTAL_STEPS } from "../questions";
import { firstIncompleteScreen } from "../schema";
import { StoryForm } from "../StoryForm";
import { StoryThanks } from "../StoryThanks";

export const metadata: Metadata = {
  title: "Tell us your story",
  robots: { index: false, follow: false },
};

export default function StoryPage({ params }: PageProps<"/story/[token]">) {
  return (
    <div className="mx-auto max-w-2xl px-5 py-10 sm:py-16">
      <Suspense fallback={<p className="py-24 text-center text-purple-900/60">Loading your story…</p>}>
        <Story params={params} />
      </Suspense>
    </div>
  );
}

async function Story({ params }: { params: PageProps<"/story/[token]">["params"] }) {
  const { token } = await params;
  const found = await getStoryByToken(token);
  if (!found) notFound();

  const { app, story } = found;
  if (app.questionnaire_completed_at && hasOpenFollowUps(story)) {
    return (
      <FollowUpForm
        token={token}
        firstName={app.name.split(" ")[0]}
        questions={openFollowUps(story).map((f) => f.question)}
      />
    );
  }
  if (app.questionnaire_completed_at) return <StoryThanks />;

  // current_step may come from an older, longer questionnaire, so never start past the first open question.
  const answers = story?.answers ?? {};
  const missing = firstIncompleteScreen(answers);
  const lastOpen = missing === -1 ? TOTAL_STEPS - 1 : missing;

  return (
    <StoryForm
      token={token}
      firstName={app.name.split(" ")[0]}
      applicationStory={app.first_customers_story}
      initialAnswers={answers}
      initialStep={Math.min(story?.current_step ?? 0, lastOpen)}
      initialOpenToVideo={story?.open_to_video ?? false}
      initialRevenuePublic={app.revenue_public}
      hasScreenshot={Boolean(story?.revenue_screenshot_path)}
      hasPostScreenshot={Boolean(story?.post_screenshot_path)}
      founderPhotoUrl={publicImageUrl(story?.founder_photo_path)}
      workspacePhotoUrl={publicImageUrl(story?.workspace_photo_path)}
      productImageUrl={publicImageUrl(story?.product_image_path)}
      initialSectionImages={shownSectionImages(story?.section_images)}
    />
  );
}
