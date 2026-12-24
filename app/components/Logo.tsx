/** The "MA" monogram. Same artwork as public/favicon.svg; keep the two in sync. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden focusable="false">
      <rect width="64" height="64" rx="10" fill="#FFB04A" />
      <path
        d="M13 46 21 18 30 38 39 18 51 46M32.3 33H45.4"
        fill="none"
        stroke="#0F2527"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
