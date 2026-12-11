import { LoopVideo } from "./LoopVideo";

/**
 * The three promises of the show as a bento grid. Every card leads with a visual
 * (a phone, a revenue dashboard, a real clip) and keeps the copy to one line.
 */

const card = "relative isolate overflow-hidden rounded-3xl";

function Kicker({ n, children, className = "" }: { n: string; children: React.ReactNode; className?: string }) {
  return (
    <p className={`label flex items-center gap-2 ${className}`}>
      <span className="rounded-full bg-current/10 px-2 py-0.5 tabular-nums">{n}</span>
      {children}
    </p>
  );
}

/** 01: a phone with the DM that turned into the first sale. */
function PhoneVisual() {
  return (
    <div className="relative mx-auto w-[240px]" aria-hidden="true">
      {/* Payment notification, floating over the phone */}
      <div className="absolute top-14 -right-6 -left-6 z-10 flex items-center gap-2.5 rounded-2xl bg-white/95 p-2.5 shadow-[0_18px_40px_rgba(46,8,96,0.35)] backdrop-blur">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-600 text-white">
          <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor">
            <path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm.9 12.4v1.1H9.2v-1.1c-1.3-.2-2.3-1-2.4-2.3h1.6c.1.6.6 1 1.6 1 .9 0 1.4-.4 1.4-.9 0-.5-.4-.8-1.6-1.1-1.7-.4-2.7-.9-2.7-2.2 0-1.1.9-1.9 2.1-2.1V5.5h1.7v1.3c1.2.2 2 1 2.1 2.1h-1.6c-.1-.5-.5-.9-1.3-.9-.8 0-1.3.4-1.3.9 0 .5.5.7 1.7 1 1.6.4 2.6.9 2.6 2.3 0 1.2-.9 2-2.2 2.2Z" />
          </svg>
        </span>
        <span className="min-w-0 flex-1 text-purple-900">
          <span className="flex justify-between text-[11px] font-semibold text-purple-900/50">
            <span>PAYMENTS</span>
            <span>now</span>
          </span>
          <span className="block text-[13px] font-bold">Payment received: $19.00</span>
          <span className="block truncate text-xs text-purple-900/60">Your first customer 🎉</span>
        </span>
      </div>

      {/* Phone */}
      <div className="rounded-[36px] bg-purple-900 p-2 shadow-[0_24px_48px_rgba(46,8,96,0.45)]">
        <div className="relative h-[420px] overflow-hidden rounded-[30px] bg-[#f5f5f7]">
          <div className="absolute top-2 left-1/2 h-5 w-20 -translate-x-1/2 rounded-full bg-purple-900" />
          <div className="flex justify-between px-6 pt-3 text-[11px] font-semibold text-purple-900">
            <span>9:41</span>
            <span>●●● ▮</span>
          </div>
          <div className="mt-5 flex items-center gap-2 border-b border-purple-900/10 px-4 pb-3">
            <span className="h-8 w-8 rounded-full bg-linear-to-br from-lime-300 to-lime-500" />
            <span className="text-xs leading-tight">
              <span className="block font-bold text-purple-900">New message</span>
              <span className="text-purple-900/50">from your launch post</span>
            </span>
          </div>
          <div className="flex flex-col gap-2 px-3 pt-20 text-[13px] font-medium">
            <span className="max-w-[80%] self-start rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-purple-900 shadow-sm">
              hey, saw your post. does it do invoices?
            </span>
            <span className="max-w-[80%] self-end rounded-2xl rounded-br-sm bg-purple-600 px-3 py-2 text-white">
              yes! want to try it?
            </span>
            <span className="max-w-[80%] self-start rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-purple-900 shadow-sm">
              just paid 🙌
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 02: a revenue dashboard. Numbers stay hidden until real guests fill them in. */
function DashboardVisual() {
  // A steady climb, the shape most stories have: flat for months, then it bends.
  const points = [4, 5, 5, 7, 8, 11, 14, 19, 24, 31, 39, 48];
  const w = 320;
  const h = 120;
  const max = 52;
  const xy = points.map((p, i) => [(i / (points.length - 1)) * w, h - (p / max) * h] as const);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${w},${h} L0,${h} Z`;

  return (
    <div
      className="w-full rounded-2xl border border-purple-900/10 bg-white p-4 shadow-[0_20px_40px_rgba(46,8,96,0.16)]"
      aria-hidden="true"
    >
      <div className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-purple-900/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-purple-900/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-purple-900/15" />
        <span className="ml-3 text-xs font-semibold text-purple-900/50">Revenue · last 12 months</span>
      </div>

      <div className="mt-3 flex items-end justify-between">
        <div>
          <span className="block text-xs font-semibold text-purple-900/50">Monthly revenue</span>
          <span className="font-mono text-3xl font-extrabold text-purple-900">
            $<span className="blur-[6px] select-none">4,870</span>
          </span>
        </div>
        <span className="rounded-full bg-lime-300 px-2.5 py-1 text-xs font-bold whitespace-nowrap text-purple-900">▲ in the episode</span>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 h-20 w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="promise-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#6a1bc2" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#6a1bc2" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={w} y1={h * f} y2={h * f} stroke="#2e0860" strokeOpacity="0.07" />
        ))}
        <path d={area} fill="url(#promise-area)" />
        <path d={line} fill="none" stroke="#6a1bc2" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <circle cx={xy[0][0] + 2} cy={xy[0][1]} r="4" fill="#c8f560" stroke="#2e0860" strokeWidth="2" />
      </svg>

      <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-purple-900/10 pt-3 text-purple-900">
        {[
          ["Days to 1st sale", "14"],
          ["Customers", "212"],
          ["Team", "1"],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-[11px] font-semibold text-purple-900/50">{k}</dt>
            <dd className="font-mono text-base font-bold blur-[5px] select-none">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Pin({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold backdrop-blur-md">
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-lime-500" fill="currentColor" aria-hidden="true">
        <path d="M8 1a5 5 0 0 0-5 5c0 3.6 5 9 5 9s5-5.4 5-9a5 5 0 0 0-5-5Zm0 7a2 2 0 1 1 0-4 2 2 0 0 1 0 4Z" />
      </svg>
      {children}
    </span>
  );
}

export function Promises() {
  return (
    <section className="relative overflow-hidden bg-purple-900 text-white">
      {/* Soft glow so the dark band has depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-purple-600/40 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl px-5 py-14 sm:py-16">
        <h2 className="max-w-2xl text-2xl leading-[1.15] font-extrabold tracking-tight sm:text-4xl">
          No unicorns. No &ldquo;hustle harder&rdquo;. <span className="text-lime-500">Just how it really started.</span>
        </h2>

        <div className="mt-10 grid gap-4 lg:grid-cols-5 lg:grid-rows-2">
          {/* 01 First customers: tall, phone cropped by the card edge */}
          <article className={`${card} flex flex-col bg-lime-300 text-purple-900 lg:col-span-2 lg:row-span-2`}>
            <div className="p-6 pb-0">
              <Kicker n="01">First customers</Kicker>
              <h3 className="mt-3 text-2xl leading-tight font-extrabold">
                The first post. The first DM. The first $100.
              </h3>
            </div>
            <div className="mt-auto -mb-20 px-6 pt-8">
              <PhoneVisual />
            </div>
          </article>

          {/* 02 Real numbers */}
          <article className={`${card} grid items-center gap-6 bg-white p-6 text-purple-900 sm:grid-cols-[1fr_1.35fr] lg:col-span-3`}>
            <div>
              <Kicker n="02">Real numbers</Kicker>
              <h3 className="mt-3 text-2xl leading-tight font-extrabold">On screen. Not rounded up.</h3>
              <p className="mt-2 text-sm text-purple-900/70">Revenue, days to the first sale, team size.</p>
            </div>
            <DashboardVisual />
          </article>

          {/* 03 Laptop life: a real clip */}
          <article className={`${card} flex min-h-[260px] flex-col justify-between bg-purple-600 p-6 lg:col-span-3`}>
            <LoopVideo src="/places/chiang-mai.mp4" className="absolute inset-0 -z-10 h-full w-full" />
            <div className="absolute inset-0 -z-10 bg-linear-to-t from-purple-900/90 via-purple-900/30 to-purple-900/10" />
            <div className="flex flex-wrap gap-2">
              <Pin>Bali</Pin>
              <Pin>Chiang Mai</Pin>
              <Pin>Mexico City</Pin>
              <Pin>Your kitchen</Pin>
            </div>
            <div>
              <Kicker n="03">Built with AI, run from a laptop</Kicker>
              <h3 className="mt-3 max-w-md text-2xl leading-tight font-extrabold">
                What normal people build with AI, and the life it pays for.
              </h3>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
