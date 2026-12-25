const HAIR = 'M13.8,38A4 4 0 0 1 9.7,32.1A4 4 0 0 1 9.5,25A4 4 0 0 1 10.4,18A4.1 4.1 0 0 1 15.2,12.4A4.2 4.2 0 0 1 20.7,7.4A4.3 4.3 0 0 1 28.2,5.8A4.3 4.3 0 0 1 35.9,5A4.3 4.3 0 0 1 42.9,8.1A4.2 4.2 0 0 1 49.4,11.9A4.1 4.1 0 0 1 52.8,18.3A4 4 0 0 1 55.3,25A4 4 0 0 1 53.6,31.9A4 4 0 0 1 50.9,38.5Z';
const FACE = 'M19 27C19 19 24 16 32 16S45 19 45 27C45 41 42.500 59 32 59S19 41 19 27Z';
const EARS = 'M19.500 31.500C15 29.500 14.500 38.500 20 39ZM44.500 31.500C49 29.500 49.500 38.500 44 39Z';
const FRINGE = 'M18.600 30C17.500 20 23 14 32 14S46.500 20 45.400 30C44.700 26.500 43.800 24.500 42 23.500C40.500 25.400 38.200 23.800 37.200 22.300C35.400 24.600 32.600 23.600 31.600 22C29.800 24.400 27 23.900 26 22.600C24.800 24.700 22.800 24.800 21.800 23.900C20 25.500 19.200 27.500 18.600 30Z';
const BEARD = 'M23.600 47.500C22.500 43 27 41 32 43.400C37 41 41.500 43 40.400 47.500C39.800 45.600 36.500 44.700 32 45.700C27.500 44.700 24.200 45.600 23.600 47.500ZM26.300 53C27.500 51.300 30 52.600 32 51.600C34 52.600 36.500 51.300 37.700 53C37.800 57 35.500 60.800 32 60.800S26.200 57 26.300 53Z';
const SHADES = 'M17.6 28.8H46.4L46 31.2 44.6 31.6C44.4 37.8 42.3 39.4 38.8 39.4C35.2 39.4 33.5 36.8 33 32.6H31C30.5 36.8 28.8 39.4 25.2 39.4C21.7 39.4 19.6 37.8 19.4 31.6L18 31.2Z';

/**
 * Zizo as a sticker. In the light theme he wears his sunglasses, at night they're up in his hair, and pointing at him
 * moves them (`.logo-shades` in app.css). The files public/favicon.svg, favicon-32.png and apple-touch-icon.png are
 * the same drawing with the sunglasses on; keep them in sync.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden>
      <path d={HAIR + FACE + EARS + BEARD} fill="#fffaf0" stroke="#fffaf0" strokeWidth="5" strokeLinejoin="round" />
      <path d={HAIR} fill="#1f1713" />
      <path d={EARS} fill="#c58a5c" />
      <path d={FACE} fill="#c58a5c" />
      <path d={FRINGE + BEARD} fill="#1f1713" />
      <path d="M28 47.7C30 49.9 34 49.9 36.2 47.3" stroke="#7a3f28" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M31 37.5C29.5 40.3 31 41 33 40.6" stroke="#9a6238" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M22.5 26.8C24.5 25.6 27 25.5 29 26.3M35 26.3C37 25.5 39.5 25.6 41.5 26.8" stroke="#1f1713" strokeWidth="2.2" strokeLinecap="round" />
      <g fill="#fffaf0" stroke="#1f1713" strokeWidth="1.7">
        <rect x="20.6" y="29" width="10" height="8.4" rx="3" />
        <rect x="33.4" y="29" width="10" height="8.4" rx="3" />
        <path d="M30.6 31.6H33.4M17.8 31.5H20.6M43.4 31.5H46.2" />
      </g>
      <g fill="#1f1713">
        <circle cx="26.2" cy="33.5" r="1.9" />
        <circle cx="37.8" cy="33.5" r="1.9" />
      </g>
      <g className="logo-shades">
        <path d={SHADES} fill="#0e0c0b" stroke="#6b5748" strokeWidth="1" strokeLinejoin="round" />
        <path d="M22.6 35.2 25.6 31.8M36.4 35.2 39.4 31.8" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}
