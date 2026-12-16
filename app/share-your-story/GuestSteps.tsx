const guestSteps = [
  { title: "Tell us the basics", text: "A short form: what you built, what it earns, where the first customer came from. About 2 minutes." },
  { title: "Answer the questions", text: "Mostly clicks: price, channels, tools, what didn't work." },
  { title: "Interview with Robert (optional)", text: "A relaxed video call about how it really went." },
  { title: "Go live", text: "Your written story with a link to your product, plus the video if we recorded one." },
];

export function GuestSteps() {
  return (
    <ol className="mt-4 flex flex-col gap-5">
      {guestSteps.map((step, i) => (
        <li key={step.title} className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lime-300 text-sm font-extrabold text-purple-900">
            {i + 1}
          </span>
          <div>
            <p className="font-bold">{step.title}</p>
            <p className="mt-0.5 text-purple-900/80">{step.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
