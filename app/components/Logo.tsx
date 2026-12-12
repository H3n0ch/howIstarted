/** HIS speech bubble: white H and S with the lime "I" bar. `light` is for dark backgrounds. */
export function LogoMark({ className = "h-9 w-9", light = false }: { className?: string; light?: boolean }) {
  // Theme variables (globals.css), so the mark follows the palette.
  const bubble = light ? "var(--color-lime-500)" : "var(--color-purple-600)";
  const letters = light ? "var(--color-purple-900)" : "#FFFFFF";
  const bar = light ? "var(--color-purple-600)" : "var(--color-lime-500)";
  return (
    <svg viewBox="0 0 74 74" className={className} aria-hidden="true">
      <rect width="74" height="58" rx="13" fill={bubble} />
      <path d="M15 55 L15 72 L31 55 Z" fill={bubble} />
      <path d="M14 18h5.5v9.5h7V18H32v22h-5.5v-8h-7v8H14z" fill={letters} />
      <rect x="35" y="18" width="5" height="22" rx="1" fill={bar} />
      <path
        d="M58.5 23.5C56.5 19.5 46 19.5 46 25.2C46 30.6 58.5 28.4 58.5 34.2C58.5 40.2 47.5 40.2 45.5 35.8"
        fill="none"
        stroke={letters}
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <span className={`text-lg font-extrabold tracking-tight ${light ? "text-white" : "text-purple-900"}`}>
      How {light ? <span className="text-lime-500">I</span> : "I"} Started
    </span>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark light={light} />
      <Wordmark light={light} />
    </span>
  );
}
