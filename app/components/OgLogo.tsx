/** The logo mark for generated preview images (next/og): fixed colors, because CSS variables don't work there. */
export function OgLogo({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 74 74">
      <rect width="74" height="58" rx="13" fill="#6A1BC2" />
      <path d="M15 55 L15 72 L31 55 Z" fill="#6A1BC2" />
      <path d="M25 12.5h14a11 11 0 0 1 0 22h-6v11h-8z" fill="#B8FF4A" />
      <circle cx="39" cy="23.5" r="4.75" fill="#6A1BC2" />
    </svg>
  );
}
