"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { ImageUpload } from "../components/ImageUpload";
import { createImageUploadUrl, createProofUploadUrl, finishStory, saveStoryStep } from "./actions";
import { ChannelMix } from "./inputs/ChannelMix";
import { ChoiceChips, MultiChips } from "./inputs/ChoiceChips";
import { MoneyInput } from "./inputs/MoneyInput";
import { ProofUpload } from "./inputs/ProofUpload";
import { PROOF_STEP, SCREENS, STORY_INTRO, STORY_SECTIONS, TOTAL_STEPS, type Question } from "./questions";
import { validateQuestion, type Answers } from "./schema";
import { StoryThanks } from "./StoryThanks";

const PARTS = STORY_SECTIONS.length + 1;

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
  /** What the founder wrote in the apply form, quoted above the first-customer question. */
  applicationStory?: string;
  /** Local-only mode for /story/preview: validates in the browser, never calls the server. */
  preview?: boolean;
}) {
  const [step, setStep] = useState(initialStep);
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [error, setError] = useState<string | null>(null);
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
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function setAnswer(q: Question, value: string) {
    setAnswers((a) => ({ ...a, [q.id]: value }));
    setError(null);
  }

  /** Validates and saves the current screen, then moves on. */
  function submitAnswer(raw: string) {
    if (!screen) return;
    const q = screen.question;
    const check = validateQuestion(q, raw);
    if (!check.ok) return setError(check.error);
    if (isThin(q, check.value) && nudged !== q.id) return setNudged(q.id);
    if (preview) {
      setAnswers((a) => ({ ...a, [q.id]: check.value }));
      return goTo(step + 1);
    }
    startTransition(async () => {
      const res = await saveStoryStep(token, step, check.value);
      if (res.ok) {
        setAnswers((a) => ({ ...a, [q.id]: check.value }));
        goTo(step + 1);
        return;
      }
      if (res.completed) return setDone(true);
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
    submitAnswer(answers[screen.question.id] ?? "");
  }

  const q = screen?.question;
  const value = q ? (answers[q.id] ?? "") : "";
  const errorId = "story-error";
  const canSkip = q && !q.required && !value.trim();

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
            Part {isProofStep ? PARTS : screen.sectionIndex + 1} of {PARTS}: {isProofStep ? PROOF_STEP.title : screen.section.title}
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
        {q ? (
          <div key={q.id} className="flex flex-col gap-4">
            {screen.first && screen.section.intro && (
              <p className="rounded-xl bg-lime-100 px-4 py-2.5 text-sm font-medium text-purple-900/80">
                {screen.section.intro}
              </p>
            )}
            {q.showApplicationStory && applicationStory.trim() && (
              <figure className="rounded-xl border-l-4 border-purple-300 bg-purple-50 px-4 py-3">
                <figcaption className="text-xs font-semibold uppercase tracking-wide text-purple-600">
                  What you told us when you applied
                </figcaption>
                <blockquote className="mt-1.5 max-h-48 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-purple-900/80">
                  {applicationStory.trim()}
                </blockquote>
              </figure>
            )}
            <label htmlFor={`field-${q.id}`} className="text-2xl font-extrabold leading-snug sm:text-3xl">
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
                describedBy={error ? errorId : undefined}
                onChange={(v) => setAnswer(q, v)}
              />
            ) : q.kind === "choice" ? (
              <ChoiceChips
                name={q.label}
                options={q.options ?? []}
                value={value}
                disabled={pending}
                onPick={(v) => {
                  setAnswer(q, v);
                  submitAnswer(v);
                }}
              />
            ) : q.kind === "multi" ? (
              <MultiChips
                name={q.label}
                options={q.options ?? []}
                value={value}
                disabled={pending}
                onChange={(v) => setAnswer(q, v)}
              />
            ) : q.kind === "mix" ? (
              <ChannelMix options={q.options ?? []} value={value} onChange={(v) => setAnswer(q, v)} />
            ) : (
              <StoryText
                q={q}
                value={value}
                invalid={Boolean(error)}
                describedBy={error ? errorId : undefined}
                onChange={(v) => setAnswer(q, v)}
                onSubmitShortcut={() => formRef.current?.requestSubmit()}
              />
            )}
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

        {q && !error && nudged === q.id && isThin(q, value) && (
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
            className={`${canSkip ? "btn-secondary" : "btn-primary"} px-8 py-3.5 text-base`}
          >
            {pending ? "Saving…" : isProofStep ? "Submit my story" : canSkip ? "Skip" : "Next →"}
          </button>
        </div>
      </form>
    </div>
  );
}

function countWords(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

/** Less than half of what makes a good section: worth asking once for one more detail. */
function isThin(q: Question, value: string) {
  const words = countWords(value);
  return Boolean(q.nudge && q.goodWords && words > 0 && words < q.goodWords / 2);
}

function StoryText({
  q,
  value,
  invalid,
  describedBy,
  onChange,
  onSubmitShortcut,
}: {
  q: Question;
  value: string;
  invalid: boolean;
  describedBy?: string;
  onChange: (v: string) => void;
  onSubmitShortcut: () => void;
}) {
  const words = countWords(value);
  return (
    <div className="flex flex-col gap-1.5">
      <textarea
        id={`field-${q.id}`}
        name={q.id}
        rows={q.rows ?? 4}
        value={value}
        placeholder={q.placeholder}
        autoFocus
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            onSubmitShortcut();
          }
        }}
        className={`field field-sizing-content max-h-[60vh] min-h-32 resize-y text-base leading-relaxed ${invalid ? "border-red-500" : ""}`}
      />
      <span
        className={`self-end text-xs tabular-nums ${q.goodWords && words >= q.goodWords ? "font-semibold text-lime-700" : "text-purple-900/40"}`}
      >
        {words} {words === 1 ? "word" : "words"}
        {q.goodWords && (words >= q.goodWords ? " · great, that's a full section" : ` · the best stories have ${q.goodWords}+ here`)}
      </span>
    </div>
  );
}
