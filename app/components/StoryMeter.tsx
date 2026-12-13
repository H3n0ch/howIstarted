export function countWords(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

/** Share of the goal needed for each step. The first one lights up with the first word. */
const STEPS = [
  { share: 0, text: "Good start. Keep going." },
  { share: 0.3, text: "Getting there. Add a number or an exact detail." },
  { share: 0.6, text: "Good. One more detail makes it great." },
  { share: 1, text: "Great, that gives us plenty to work with." },
];

/**
 * Bar below a text field that fills up while the founder writes. It only counts words and only
 * encourages: it never blocks sending. `goal` is the word count where the bar is full.
 */
export function StoryMeter({
  text,
  goal,
  empty = "The more detail you give, the better your article.",
}: {
  text: string;
  goal: number;
  /** Shown before the first word. */
  empty?: string;
}) {
  const words = countWords(text);
  const reached = words ? STEPS.filter((s) => words >= s.share * goal).length : 0;
  const full = reached === STEPS.length;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-1.5" aria-hidden="true">
        {STEPS.map((s, i) => (
          <span
            key={s.share}
            className={`h-1.5 flex-1 rounded-full transition-colors ${i >= reached ? "bg-purple-900/10" : full ? "bg-lime-500" : "bg-purple-600"}`}
          />
        ))}
      </div>
      <div className="flex items-baseline justify-between gap-4 text-xs text-purple-900/70">
        <p aria-live="polite">{reached ? STEPS[reached - 1].text : empty}</p>
        <p className="shrink-0 tabular-nums">
          {full ? `${words} words` : words ? `${words} of about ${goal} words` : `about ${goal} words`}
        </p>
      </div>
    </div>
  );
}
