"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { ImageUpload } from "../components/ImageUpload";
import { InfoTip } from "../components/InfoTip";
import { SectionImages } from "../components/SectionImages";
import { countWords, StoryMeter } from "../components/StoryMeter";
import { IMAGE_SECTIONS, type ShownSectionImage } from "../lib/section-images";
import { createImageUploadUrl, createProofUploadUrl, finishStory, saveStorySectionImages, saveStoryStep } from "./actions";
import { ChannelMix } from "./inputs/ChannelMix";
import { ChoiceChips, MultiChips } from "./inputs/ChoiceChips";
import { MoneyInput } from "./inputs/MoneyInput";
import { ProofUpload } from "./inputs/ProofUpload";
import { PROOF_STEP, SCREENS, STORY_INTRO, TOTAL_STEPS, type Question } from "./questions";
import { validateScreen, type Answers, type FieldErrors } from "./schema";
import { StoryThanks } from "./StoryThanks";

export function StoryForm({
  token,
  firstName,
  initialAnswers,
  initialStep,
  initialOpenToVideo,
  initialRevenuePublic,
  hasScreenshot,
  hasPostScreenshot = false,
  founderPhotoUrl = null,
  workspacePhotoUrl = null,
  productImageUrl = null,
  initialSectionImages = [],
  applicationStory = "",
  preview = false,
}: {
  token: string;
  firstName: string;
  initialAnswers: Answers;
  initialStep: number;
  initialOpenToVideo: boolean;
  /** From the apply form; the founder can change it on the last step. */
  initialRevenuePublic: boolean;
  hasScreenshot: boolean;
  hasPostScreenshot?: boolean;
  /** Images uploaded on an earlier visit, shown until replaced. */
  founderPhotoUrl?: string | null;
  workspacePhotoUrl?: string | null;
  productImageUrl?: string | null;
  /** Pictures for single article sections, asked below the matching question. */
  initialSectionImages?: ShownSectionImage[];
  /** What the founder wrote in the apply form, quoted above the first-customer question. */
  applicationStory?: string;
  /** Local-only mode for /story/preview: validates in the browser, never calls the server. */
  preview?: boolean;
}) {
  const [step, setStep] = useState(initialStep);
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [error, setError] = useState<string | null>(null);
  /** Per question, shown right below it. `error` is for everything else (saving, permissions). */
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [done, setDone] = useState(false);
  /** Question whose short-answer nudge was shown. It shows once, the next click moves on. */
  const [nudged, setNudged] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [revenuePublic, setRevenuePublic] = useState(initialRevenuePublic);
  const [openToVideo, setOpenToVideo] = useState(initialOpenToVideo);
  const [postText, setPostText] = useState(initialAnswers.q9 ?? "");
  const [screenshotPath, setScreenshotPath] = useState<string | null>(null);
  const [postScreenshotPath, setPostScreenshotPath] = useState<string | null>(null);
  const [founderPhotoPath, setFounderPhotoPath] = useState<string | null>(null);
  const [workspacePhotoPath, setWorkspacePhotoPath] = useState<string | null>(null);
  const [productImagePath, setProductImagePath] = useState<string | null>(null);
  const [sectionImages, setSectionImages] = useState(initialSectionImages);
  const [uploading, setUploading] = useState(0);
  const onBusy = (busy: boolean) => setUploading((n) => n + (busy ? 1 : -1));
  const [pending, startTransition] = useTransition();
  const topRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const screen = SCREENS[step];
  const isProofStep = !screen;
  const progress = Math.round(((step + 1) / TOTAL_STEPS) * 100);

  if (done) return <StoryThanks />;

  function goTo(next: number) {
    setStep(next);
    setError(null);
    setFieldErrors({});
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function setAnswer(q: Question, value: string) {
    setAnswers((a) => ({ ...a, [q.id]: value }));
    setError(null);
    setFieldErrors((e) => Object.fromEntries(Object.entries(e).filter(([id]) => id !== q.id)));
  }

  /** Marks the open questions and scrolls to the first one, which can be above the fold on a click page. */
  function showFieldErrors(errors: FieldErrors) {
    setFieldErrors(errors);
    const first = screen?.questions.find((q) => errors[q.id]);
    if (first) document.getElementById(`question-${first.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /** Validates and saves the current screen, then moves on. */
  function submitScreen() {
    if (!screen) return;
    setError(null);
    const check = validateScreen(screen.questions, answers);
    if (!check.ok) return showFieldErrors(check.errors);
    const thin = screen.questions.find((q) => isThin(q, check.values[q.id]));
    if (thin && nudged !== thin.id) return setNudged(thin.id);
    if (preview) {
      setAnswers((a) => ({ ...a, ...check.values }));
      return goTo(step + 1);
    }
    startTransition(async () => {
      const res = await saveStoryStep(token, step, check.values);
      if (res.ok) {
        setAnswers((a) => ({ ...a, ...check.values }));
        goTo(step + 1);
        return;
      }
      if (res.completed) return setDone(true);
      if (res.fieldErrors) return showFieldErrors(res.fieldErrors);
      setError(res.error);
    });
  }

  function onFinish() {
    if (!consent) return setError("Please agree so we can publish your story.");
    if (!privacyConsent) return setError("Please agree to the privacy policy.");
    if (preview) return setDone(true);
    startTransition(async () => {
      const res = await finishStory(token, {
        screenshotPath,
        postScreenshotPath,
        postText,
        founderPhotoPath,
        workspacePhotoPath,
        productImagePath,
        consent,
        privacyConsent,
        revenuePublic,
        openToVideo,
      });
      if (res.ok || res.completed) return setDone(true);
      if (res.step != null) goTo(res.step);
      setError(res.error);
    });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isProofStep) return onFinish();
    submitScreen();
  }

  const errorId = "story-error";

  /** The picture fields that belong to a question, or nothing. */
  function pictureFields(questionId: string) {
    const sections = IMAGE_SECTIONS.filter((s) => s.question === questionId);
    if (sections.length === 0) return null;
    return (
      <div className="mt-2 flex flex-col gap-4 border-t border-purple-900/10 pt-5">
        <div className="relative flex items-center gap-2">
          <p className="font-bold">
            Got pictures for this part? <span className="ml-1 text-sm font-medium text-purple-900/40">optional</span>
          </p>
          <InfoTip label="About the pictures">
            <span className="block font-semibold">Ideas</span>
            {sections.flatMap((s) => s.ideas).map((idea) => (
              <span key={idea} className="block">
                • {idea}
              </span>
            ))}
            <span className="mt-2 block">
              Everyone can see them in your article. Blur or black out names, emails and anything private first. PNG, JPG
              or WebP.
            </span>
          </InfoTip>
        </div>
        {sections.map((section) => (
          <SectionImages
            key={section.key}
            section={section}
            images={sectionImages.filter((i) => i.section === section.key)}
            preview={preview}
            disabled={pending}
            getUploadUrl={(file) => createImageUploadUrl(token, "section", file)}
            save={(next) => saveStorySectionImages(token, section.key, next)}
            onChange={(next) => setSectionImages((all) => [...all.filter((i) => i.section !== section.key), ...next])}
            onBusyChange={onBusy}
          />
        ))}
      </div>
    );
  }

  return (
    <div ref={topRef} className="scroll-mt-24">
      <header>
        {preview && (
          <p className="mb-4 rounded-xl bg-lime-300 px-4 py-2 text-sm font-semibold">Preview: nothing is saved.</p>
        )}
        <p className="label text-purple-600">Hi {firstName}, tell us your story</p>
        {step === 0 && <p className="mt-4 text-base leading-relaxed text-purple-900/80 sm:text-lg">{STORY_INTRO}</p>}
      </header>

      <div className="mt-6" aria-label={`Step ${step + 1} of ${TOTAL_STEPS}`}>
        <div className="flex items-center justify-between gap-4 text-xs font-medium text-purple-900/60">
          <span>
            {isProofStep ? PROOF_STEP.title : screen.section.title}
          </span>
          <span className="shrink-0 tabular-nums">
            {step + 1} / {TOTAL_STEPS}
          </span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-purple-900/10">
          <div
            className="h-full rounded-full bg-purple-600 transition-[width] duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        {step > 0 && !preview && (
          <p className="mt-2 text-xs text-purple-900/50">
            Saved as you go. You can close this tab and continue later with the link from your email.
          </p>
        )}
      </div>

      <form
        ref={formRef}
        onSubmit={onSubmit}
        className="mt-6 flex flex-col gap-6 card-luxe rounded-3xl p-5 sm:p-8"
        noValidate
      >
        {screen ? (
          <div key={step} className="flex flex-col gap-4">
            {screen.first && screen.section.intro && (
              <p className="rounded-xl bg-lime-100 px-4 py-2.5 text-sm font-medium text-purple-900/80">
                {screen.section.intro}
              </p>
            )}
            <div className="flex flex-col gap-10">
              {screen.questions.map((q) => (
                <QuestionField
                  key={q.id}
                  q={q}
                  pictures={pictureFields(q.id)}
                  value={answers[q.id] ?? ""}
                  error={fieldErrors[q.id]}
                  compact={Boolean(screen.section.grouped)}
                  nudged={nudged === q.id}
                  disabled={pending}
                  applicationStory={applicationStory}
                  onChange={(v) => setAnswer(q, v)}
                  onSubmitShortcut={() => formRef.current?.requestSubmit()}
                />
              ))}
            </div>
          </div>
        ) : (
          <>
            <h2 className="text-2xl font-extrabold sm:text-3xl">{PROOF_STEP.title}</h2>

            <ProofUpload
              label={PROOF_STEP.postScreenshot.label}
              hint={PROOF_STEP.postScreenshot.hint}
              hasFile={hasPostScreenshot}
              preview={preview}
              disabled={pending}
              getUploadUrl={(file) => createProofUploadUrl(token, "post", file)}
              onUploaded={setPostScreenshotPath}
              onBusyChange={onBusy}
            />
            <label className="-mt-3 flex flex-col gap-1.5">
              <span className="text-sm text-purple-900/70">{PROOF_STEP.postTextLabel}</span>
              <textarea
                rows={3}
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                className="field resize-y"
              />
            </label>

            <ImageUpload
              label={PROOF_STEP.founderPhoto.label}
              hint={PROOF_STEP.founderPhoto.hint}
              currentUrl={founderPhotoUrl}
              round
              preview={preview}
              disabled={pending}
              getUploadUrl={(file) => createImageUploadUrl(token, "founder", file)}
              onUploaded={setFounderPhotoPath}
              onBusyChange={onBusy}
            />
            <ImageUpload
              label={PROOF_STEP.workspacePhoto.label}
              hint={PROOF_STEP.workspacePhoto.hint}
              currentUrl={workspacePhotoUrl}
              preview={preview}
              disabled={pending}
              getUploadUrl={(file) => createImageUploadUrl(token, "workspace", file)}
              onUploaded={setWorkspacePhotoPath}
              onBusyChange={onBusy}
            />
            <ImageUpload
              label={PROOF_STEP.productImage.label}
              hint={PROOF_STEP.productImage.hint}
              currentUrl={productImageUrl}
              preview={preview}
              disabled={pending}
              getUploadUrl={(file) => createImageUploadUrl(token, "product", file)}
              onUploaded={setProductImagePath}
              onBusyChange={onBusy}
            />
            <ProofUpload
              label={PROOF_STEP.screenshot.label}
              hint={PROOF_STEP.screenshot.hint}
              existingText="A screenshot is already on file. Upload again to replace it."
              hasFile={hasScreenshot}
              preview={preview}
              disabled={pending}
              getUploadUrl={(file) => createProofUploadUrl(token, "revenue", file)}
              onUploaded={setScreenshotPath}
              onBusyChange={onBusy}
            />

            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={revenuePublic}
                onChange={(e) => setRevenuePublic(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-purple-600"
              />
              <span>
                {PROOF_STEP.revenuePublicLabel}
                <span className="mt-1 block text-purple-900/60">{PROOF_STEP.revenuePublicHint}</span>
              </span>
            </label>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={openToVideo}
                onChange={(e) => setOpenToVideo(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-purple-600"
              />
              <span>{PROOF_STEP.videoLabel}</span>
            </label>

            <div className="flex flex-col gap-4 border-t border-purple-900/10 pt-6">
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    setError(null);
                  }}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-purple-600"
                />
                <span>
                  {PROOF_STEP.consentLabel} See the{" "}
                  <Link href="/terms" target="_blank" className="text-purple-600 underline">
                    terms
                  </Link>
                  . <span className="text-purple-600">*</span>
                </span>
              </label>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={privacyConsent}
                  onChange={(e) => {
                    setPrivacyConsent(e.target.checked);
                    setError(null);
                  }}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-purple-600"
                />
                <span>
                  {PROOF_STEP.privacyLabel}{" "}
                  <Link href="/privacy" target="_blank" className="text-purple-600 underline">
                    Privacy Policy
                  </Link>
                  . <span className="text-purple-600">*</span>
                </span>
              </label>
            </div>
          </>
        )}

        {error && (
          <p id={errorId} className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-3">
          {step > 0 ? (
            <button type="button" onClick={() => goTo(step - 1)} disabled={pending} className="btn-secondary px-5 py-3">
              Back
            </button>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={pending || uploading > 0}
            className="btn-primary px-8 py-3.5 text-base"
          >
            {pending ? "Saving…" : isProofStep ? "Submit my story" : "Next →"}
          </button>
        </div>
      </form>
    </div>
  );
}

/** Where the bar is full for short questions without their own goodWords: about one sentence. */
const SHORT_ANSWER_WORDS = 12;

/** Less than half of what makes a good section: worth asking once for one more detail. */
function isThin(q: Question, value: string) {
  const words = countWords(value);
  return Boolean(q.nudge && q.goodWords && words > 0 && words < q.goodWords / 2);
}

/** One question with its input, nudge and error. `compact`: smaller heading, for pages with several questions. */
function QuestionField({
  q,
  value,
  error,
  compact,
  nudged,
  disabled,
  applicationStory,
  pictures,
  onChange,
  onSubmitShortcut,
}: {
  q: Question;
  /** Upload fields for the article section this question is about. */
  pictures?: React.ReactNode;
  value: string;
  error?: string;
  compact: boolean;
  nudged: boolean;
  disabled: boolean;
  applicationStory: string;
  onChange: (v: string) => void;
  onSubmitShortcut: () => void;
}) {
  const errorId = `error-${q.id}`;
  const describedBy = error ? errorId : undefined;
  return (
    <div id={`question-${q.id}`} className="flex scroll-mt-28 flex-col gap-4">
      {q.showApplicationStory && applicationStory.trim() && (
        <figure className="rounded-xl border-l-4 border-purple-300 bg-purple-50 px-4 py-3">
          <figcaption className="text-xs font-semibold uppercase tracking-wide text-purple-600">
            What you told us at the start
          </figcaption>
          <blockquote className="mt-1.5 max-h-48 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-purple-900/80">
            {applicationStory.trim()}
          </blockquote>
        </figure>
      )}
      <label
        htmlFor={`field-${q.id}`}
        className={compact ? "text-lg font-bold leading-snug sm:text-xl" : "text-2xl font-extrabold leading-snug sm:text-3xl"}
      >
        {q.label}
        {!q.required && <span className="ml-2 align-middle text-sm font-medium text-purple-900/40">optional</span>}
      </label>
      {q.hint && <p className="-mt-2 text-sm text-purple-900/60">{q.hint}</p>}
      {q.prompts && (
        <ul className="-mt-1 flex list-disc flex-col gap-1 pl-5 text-sm text-purple-900/70">
          {q.prompts.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}

      {q.kind === "money" || q.kind === "number" ? (
        <MoneyInput
          id={`field-${q.id}`}
          whole={q.kind === "number"}
          value={value}
          placeholder={q.placeholder}
          invalid={Boolean(error)}
          describedBy={describedBy}
          onChange={onChange}
        />
      ) : q.kind === "choice" ? (
        <ChoiceChips name={q.label} options={q.options ?? []} value={value} disabled={disabled} onPick={onChange} />
      ) : q.kind === "multi" ? (
        <MultiChips name={q.label} options={q.options ?? []} value={value} disabled={disabled} onChange={onChange} />
      ) : q.kind === "mix" ? (
        <ChannelMix options={q.options ?? []} value={value} onChange={onChange} />
      ) : q.kind === "link" ? (
        <input
          id={`field-${q.id}`}
          inputMode="url"
          autoComplete="off"
          value={value}
          maxLength={500}
          placeholder={q.placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
          className={`field text-base ${error ? "border-red-500" : ""}`}
        />
      ) : (
        <StoryText
          q={q}
          compact={compact}
          value={value}
          invalid={Boolean(error)}
          describedBy={describedBy}
          onChange={onChange}
          onSubmitShortcut={onSubmitShortcut}
        />
      )}

      {!error && nudged && isThin(q, value) && (
        <p className="rounded-xl bg-lime-100 px-4 py-3 text-sm text-purple-900" role="status">
          <span className="font-semibold">One more detail would make this part of your article: </span>
          {q.nudge} Nothing to add? Just click Next again.
        </p>
      )}
      {error && (
        <p id={errorId} className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      {pictures}
    </div>
  );
}

function StoryText({
  q,
  compact,
  value,
  invalid,
  describedBy,
  onChange,
  onSubmitShortcut,
}: {
  q: Question;
  /** One of several questions on the page: no autofocus, it would jump past the first ones. */
  compact: boolean;
  value: string;
  invalid: boolean;
  describedBy?: string;
  onChange: (v: string) => void;
  onSubmitShortcut: () => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <textarea
        id={`field-${q.id}`}
        name={q.id}
        rows={q.rows ?? 4}
        value={value}
        placeholder={q.placeholder}
        autoFocus={!compact}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            onSubmitShortcut();
          }
        }}
        className={`field field-sizing-content max-h-[60vh] ${compact ? "min-h-20" : "min-h-32"} resize-y text-base leading-relaxed ${invalid ? "border-red-500" : ""}`}
      />
      <StoryMeter
        text={value}
        goal={q.goodWords ?? SHORT_ANSWER_WORDS}
        empty={q.goodWords ? undefined : "One or two sentences are enough."}
      />
    </div>
  );
}
