/**
 * Animated Pinned bubble for loading states: the P and its hole "talk" (wave one after another)
 * while a small lime bubble answers with typing dots. Pure CSS (see .his-loader in
 * globals.css), so it works in Server Components and stays still for reduced motion.
 */
export function LogoLoader({ className = "h-20 w-auto", label = "Loading" }: { className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 118 92" className={`his-loader ${className}`} role="img" aria-label={label}>
      <g className="his-loader-main">
        <rect width="74" height="58" rx="13" fill="#6A1BC2" />
        <path d="M15 55 L15 72 L31 55 Z" fill="#6A1BC2" />
        <path className="his-loader-h" d="M25 12.5h14a11 11 0 0 1 0 22h-6v11h-8z" fill="var(--color-lime-500)" />
        <circle className="his-loader-i" cx="39" cy="23.5" r="4.75" fill="#6A1BC2" />
      </g>
      <g className="his-loader-reply">
        <rect x="66" y="46" width="50" height="32" rx="10" fill="var(--color-lime-500)" stroke="#FAFAF7" strokeWidth="3" />
        <path d="M100 76 L106 90 L92 77 Z" fill="var(--color-lime-500)" />
        <circle className="his-loader-dot" cx="80" cy="62" r="3.6" fill="#6A1BC2" />
        <circle className="his-loader-dot" cx="91" cy="62" r="3.6" fill="#6A1BC2" />
        <circle className="his-loader-dot" cx="102" cy="62" r="3.6" fill="#6A1BC2" />
      </g>
    </svg>
  );
}
