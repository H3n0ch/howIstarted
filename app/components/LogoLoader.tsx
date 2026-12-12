/**
 * Animated HIS bubble for loading states: the letters "talk" (wave one after another)
 * while a small lime bubble answers with typing dots. Pure CSS (see .his-loader in
 * globals.css), so it works in Server Components and stays still for reduced motion.
 */
export function LogoLoader({ className = "h-20 w-auto", label = "Loading" }: { className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 118 92" className={`his-loader ${className}`} role="img" aria-label={label}>
      <g className="his-loader-main">
        <rect width="74" height="58" rx="13" fill="#6A1BC2" />
        <path d="M15 55 L15 72 L31 55 Z" fill="#6A1BC2" />
        <path className="his-loader-h" d="M14 18h5.5v9.5h7V18H32v22h-5.5v-8h-7v8H14z" fill="#FFFFFF" />
        <rect className="his-loader-i" x="35" y="18" width="5" height="22" rx="1" fill="var(--color-lime-500)" />
        <path
          className="his-loader-s"
          d="M58.5 23.5C56.5 19.5 46 19.5 46 25.2C46 30.6 58.5 28.4 58.5 34.2C58.5 40.2 47.5 40.2 45.5 35.8"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="5"
          strokeLinecap="round"
        />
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
