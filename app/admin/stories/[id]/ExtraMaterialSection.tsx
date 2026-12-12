import { saveExtraMaterial } from "../../actions";
import { SubmitButton } from "./SubmitButton";

const NOTICES: Record<string, string> = {
  saved: "✓ Saved. Now write or rewrite the article below, it uses this text.",
  removed: "✓ Removed.",
};

/** Optional: for when the questionnaire answers are too thin. Whatever is pasted here goes into the next draft. */
export function ExtraMaterialSection({
  applicationId,
  text,
  notice,
  error,
}: {
  applicationId: string;
  text: string;
  notice?: string;
  error?: string;
}) {
  return (
    <section id="extra" className="scroll-mt-24 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-extrabold">Extra answers (optional)</h2>
      <p className="mt-1 text-sm text-purple-900/60">
        Answers too thin? Paste whatever the founder sent you later: an email, a chat, a voice note as text, or an
        interview transcript. Add new answers below the old ones. The next draft uses all of it.
      </p>

      {notice && NOTICES[notice] && <p className="mt-4 rounded-xl bg-lime-100 px-4 py-3 text-sm">{NOTICES[notice]}</p>}
      {error && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}

      <form action={saveExtraMaterial} className="mt-4 flex flex-col gap-3">
        <input type="hidden" name="id" value={applicationId} />
        <textarea
          name="extra"
          aria-label="Extra answers"
          defaultValue={text}
          rows={8}
          className="field resize-y text-sm leading-relaxed"
        />
        <div>
          <SubmitButton pendingText="Saving…" className="btn-secondary px-4 py-2">
            Save extra answers
          </SubmitButton>
        </div>
      </form>
    </section>
  );
}
