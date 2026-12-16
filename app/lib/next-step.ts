import type { Status } from "./story";

/** The four steps from application to published story, as shown on the admin story page. */
export type StepId = "answers" | "article" | "questions" | "publish";

export type NextStep = {
  /** The card to work in, or null when there is nothing to do right now. */
  step: StepId | null;
  kind: "todo" | "waiting" | "done";
  title: string;
  hint?: string;
  /** Label of the button that jumps to the card. */
  action?: string;
};

/** What to do next with one story. The first rule that fits wins. */
export function nextStep(s: {
  status: Status;
  questionnaireDone: boolean;
  hasExtraMaterial: boolean;
  post: { status: "draft" | "published"; updated_at: string } | null;
  /** Follow-up questions are sent and not answered yet. */
  waitingForReply: boolean;
  repliedAt: string | null;
}): NextStep {
  if (s.post?.status === "published") return { step: null, kind: "done", title: "This story is live", hint: "Let the founder know: the message is ready to copy in step 4." };
  if (s.status === "rejected") return { step: null, kind: "done", title: "Rejected. Nothing to do here" };
  if (!s.questionnaireDone) {
    return {
      step: null,
      kind: "waiting",
      title: "Waiting for the founder's answers",
      hint: "You get an email when the questionnaire is done.",
    };
  }
  if (s.status === "new" && !s.post) {
    return {
      step: "answers",
      kind: "todo",
      title: "Read the answers and decide",
      hint: "Is this a good story? Choose at the end of step 1.",
      action: "Go to the answers",
    };
  }
  if (!s.post) {
    return {
      step: "article",
      kind: "todo",
      title: "Write the article",
      hint:
        s.status === "video" && !s.hasExtraMaterial
          ? "Doing an interview first? Paste the transcript under Extra answers in step 3, then write."
          : "Create the draft, then read it through.",
      action: "Go to the article",
    };
  }
  if (s.waitingForReply) {
    return {
      step: null,
      kind: "waiting",
      title: "Waiting for the founder's reply",
      hint: "You get an email when they answer. No reply? You can still publish in step 4.",
    };
  }
  if (s.repliedAt && Date.parse(s.repliedAt) > Date.parse(s.post.updated_at)) {
    return {
      step: "article",
      kind: "todo",
      title: "Work the new answers into the article",
      hint: "The founder replied. Their answers are in step 3.",
      action: "Go to the article",
    };
  }
  return {
    step: "publish",
    kind: "todo",
    title: "Read it through, then publish",
    hint: "The text is in step 2. Something missing? Ask the founder in step 3.",
    action: "Go to publish",
  };
}
