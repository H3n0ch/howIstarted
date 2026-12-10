"use client";

import { useRef, useState, useTransition } from "react";
import { createProofUploadUrl, finishStory, saveStoryStep } from "./actions";
import {
  PROOF_MAX_BYTES,
  PROOF_MIME_TYPES,
  PROOF_STEP,
  STORY_INTRO,
  STORY_SECTIONS,
  TOTAL_STEPS,
  type Question,
} from "./questions";
import { validateSection, type Answers, type FieldErrors } from "./schema";
import { StoryThanks } from "./StoryThanks";

type Upload =
  | { state: "idle" }
  | { state: "uploading"; name: string }
  | { state: "done"; name: string; path: string }
  | { state: "error"; message: string };

export function StoryForm({
  token,
  firstName,
  initialAnswers,
  initialStep,
  initialOpenToVideo,
  hasScreenshot,
  preview = false,
}: {
  token: string;
  firstName: string;
  initialAnswers: Answers;
  initialStep: number;
  initialOpenToVideo: boolean;
  hasScreenshot: boolean;
  /** Local-only mode for /story/preview: validates in the browser, never calls the server. */
  preview?: boolean;
}) {
  const [step, setStep] = useState(initialStep);
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [done, setDone] = useState(false);
  const [consent, setConsent] = useState(false);
  const [openToVideo, setOpenToVideo] = useState(initialOpenToVideo);
  const [upload, setUpload] = useState<Upload>({ state: "idle" });
  const [pending, startTransition] = useTransition();
  const topRef = useRef<HTMLDivElement>(null);

  const isProofStep = step === STORY_SECTIONS.length;
  const section = STORY_SECTIONS[step];
  const progress = Math.round(((step + 1) / TOTAL_STEPS) * 100);

  if (done) return <StoryThanks />;

  function goTo(next: number) {
    setStep(next);
    setFieldErrors({});
    setError(null);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function onSaveStep(e: React.FormEvent) {
    e.preventDefault();
    if (!section) return;
    const values = Object.fromEntries(section.questions.map((q) => [q.id, answers[q.id] ?? ""]));
    if (preview) {
      const check = validateSection(section, values);
      if (!check.ok) {
        setError("Please fill in the fields marked with *.");
        setFieldErrors(check.fieldErrors);
        return;
      }
      return goTo(step + 1);
    }
    startTransition(async () => {
      const res = await saveStoryStep(token, step, values);
      if (res.ok) {
        setSaved(true);
        goTo(step + 1);
        return;
      }
      if (res.completed) return setDone(true);
      setError(res.error);
      setFieldErrors(res.fieldErrors ?? {});
    });
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (!PROOF_MIME_TYPES[file.type]) {
      return setUpload({ state: "error", message: "Please upload an image (PNG, JPG, WebP, GIF, HEIC) or a PDF." });
    }
    if (file.size > PROOF_MAX_BYTES) return setUpload({ state: "error", message: "The file must be 5 MB or smaller." });

    if (preview) return setUpload({ state: "done", name: `${file.name} (preview, not saved)`, path: "" });

    setUpload({ state: "uploading", name: file.name });
    try {
      const res = await createProofUploadUrl(token, { type: file.type, size: file.size });
      if (!res.ok) return setUpload({ state: "error", message: res.error });

      const body = new FormData();
      body.append("cacheControl", "3600");
      body.append("", file);
      const put = await fetch(res.signedUrl, { method: "PUT", headers: { "x-upsert": "false" }, body });
      if (!put.ok) throw new Error(`Upload failed with ${put.status}`);
      setUpload({ state: "done", name: file.name, path: res.path });
    } catch (err) {
      console.error(err);
      setUpload({ state: "error", message: "Upload failed. Please try again, or skip it." });
    }
  }

  function onFinish(e: React.FormEvent) {
    e.preventDefault();
    if (!consent) return setError("Please agree so we can publish your story.");
    if (preview) return setDone(true);
    startTransition(async () => {
      const res = await finishStory(token, {
        screenshotPath: upload.state === "done" ? upload.path : null,
        consent,
        openToVideo,
      });
      if (res.ok || res.completed) return setDone(true);
      if (res.step != null) {
        goTo(res.step);
        setError(res.error);
        return;
      }
      setError(res.error);
    });
  }

  return (
    <div ref={topRef} className="scroll-mt-24">
      <header>
        {preview && (
          <p className="mb-4 rounded-xl bg-lime-300 px-4 py-2 text-sm font-semibold">Preview: nothing is saved.</p>
        )}
        <p className="label text-purple-600">Hi {firstName}, tell us your story</p>
        {step === 0 && (
          <p className="mt-4 text-base leading-relaxed text-purple-900/80 sm:text-lg">{STORY_INTRO}</p>
        )}
        {saved && step > 0 && (
          <p className="mt-3 text-sm text-purple-900/60">
            Saved. You can close this tab and continue later with the link from your email.
          </p>
        )}
      </header>

      <div className="mt-6" aria-label={`Step ${step + 1} of ${TOTAL_STEPS}`}>
        <div className="flex items-center justify-between text-xs font-medium text-purple-900/60">
          <span>Step {step + 1} of {TOTAL_STEPS}</span>
          <span>{progress}%</span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-purple-900/10">
          <div
            className="h-full rounded-full bg-purple-600 transition-[width] duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <form
        onSubmit={isProofStep ? onFinish : onSaveStep}
        className="mt-6 flex flex-col gap-6 rounded-3xl bg-white p-5 shadow-sm sm:p-8"
        noValidate
      >
        <h2 className="text-2xl font-extrabold">{isProofStep ? PROOF_STEP.title : section.title}</h2>

        {!isProofStep &&
          section.questions.map((q) => (
            <QuestionField
              key={q.id}
              q={q}
              value={answers[q.id] ?? ""}
              error={fieldErrors[q.id]}
              onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
            />
          ))}

        {isProofStep && (
          <>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold">{PROOF_STEP.screenshot.label}</span>
              <label className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-purple-900/20 bg-lime-50 px-4 py-6 text-center text-sm hover:border-purple-600">
                <span className="font-semibold text-purple-600">
                  {upload.state === "uploading" ? "Uploading…" : "Choose a file"}
                </span>
                <span className="text-xs text-purple-900/60">{PROOF_STEP.screenshot.hint}</span>
                <input
                  type="file"
                  accept={Object.keys(PROOF_MIME_TYPES).join(",")}
                  className="sr-only"
                  disabled={upload.state === "uploading" || pending}
                  onChange={(e) => onFile(e.target.files?.[0])}
                />
              </label>
              {upload.state === "done" && (
                <p className="text-sm font-medium text-purple-700">✓ Uploaded: {upload.name}</p>
              )}
              {upload.state === "idle" && hasScreenshot && (
                <p className="text-sm text-purple-900/60">A screenshot is already on file. Upload again to replace it.</p>
              )}
              {upload.state === "error" && <p className="text-sm text-red-700">{upload.message}</p>}
            </div>

            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-purple-600"
              />
              <span>
                {PROOF_STEP.consentLabel} <span className="text-purple-600">*</span>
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
          </>
        )}

        {error && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          {step > 0 ? (
            <button type="button" onClick={() => goTo(step - 1)} disabled={pending} className="btn-secondary">
              Back
            </button>
          ) : (
            <span className="text-xs text-purple-900/60"><span className="text-purple-600">*</span> required</span>
          )}
          <button
            type="submit"
            disabled={pending || upload.state === "uploading"}
            className="btn-primary px-8 py-3.5 text-base"
          >
            {pending ? "Saving…" : isProofStep ? "Submit my story" : "Save and continue"}
          </button>
        </div>
      </form>
    </div>
  );
}

function QuestionField({
  q,
  value,
  error,
  onChange,
}: {
  q: Question;
  value: string;
  error?: string;
  onChange: (v: string) => void;
}) {
  const id = `field-${q.id}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {q.label}
        {q.required && <span className="text-purple-600"> *</span>}
      </label>
      <textarea
        id={id}
        name={q.id}
        rows={q.rows ?? 4}
        value={value}
        placeholder={q.placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={`field resize-y ${error ? "border-red-500" : ""}`}
      />
      {error && (
        <span id={`${id}-error`} className="text-xs text-red-700">
          {error}
        </span>
      )}
    </div>
  );
}
