import type { Metadata } from "next";
import { StoryForm } from "../StoryForm";

export const metadata: Metadata = {
  title: "Story questionnaire preview",
  robots: { index: false, follow: false },
};

/** Shows the questionnaire without a database. Nothing is saved. */
export default function StoryPreviewPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-10 sm:py-16">
      <StoryForm
        token="preview"
        firstName="Preview"
        applicationStory="Posted in r/smallbusiness, a few people DMed me and one of them paid after the free trial."
        initialAnswers={{}}
        initialStep={0}
        initialOpenToVideo={false}
        initialRevenuePublic={true}
        hasScreenshot={false}
        preview
      />
    </div>
  );
}
