import { useId } from "react";

/** Anotô mark: a white "o" with a circumflex on a purple tile. Same artwork as public/logo.svg. */
export default function Logo({ size = 28 }: { size?: number }) {
  // Unique per instance: a gradient defined inside a display:none copy of the logo does not render in Chrome.
  const gradId = "anoto-logo-" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg className="logo" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8f5fd6" />
          <stop offset="1" stopColor="#55298c" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradId})`} />
      <circle cx="32" cy="40" r="11" fill="none" stroke="#fff" strokeWidth="6" />
      <path d="M21 25L32 15l11 10" fill="none" stroke="#e4d2fa" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
