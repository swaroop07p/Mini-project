import React from 'react';

/**
 * Signature Question Intelligence System emblem:
 * A clean exam paper sheet framing a larger question glyph with a floating AI insight spark.
 */
export default function BrandLogo({ className = 'w-5 h-5', ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {/* Question paper sheet with open top-right corner */}
      <path
        d="M12.25 3.1H6.5A2.25 2.25 0 0 0 4.25 5.35V18.75A2.25 2.25 0 0 0 6.5 21H17.5A2.25 2.25 0 0 0 19.75 18.75V11.25"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.92"
      />
      {/* Top-right AI intelligence spark (shifted slightly outward for breathing room) */}
      <path
        d="M19.25 1.45Q19.87 4.23 22.65 4.85Q19.87 5.47 19.25 8.25Q18.63 5.47 15.85 4.85Q18.63 4.23 19.25 1.45Z"
        fill="currentColor"
      />
      {/* Enlarged inner question arc */}
      <path
        d="M8.15 9.7C8.15 7.75 9.8 6.45 12 6.45C14.2 6.45 15.85 7.7 15.85 9.55C15.85 11.25 12 11.8 12 13.75"
        stroke="currentColor"
        strokeWidth="2.45"
        strokeLinecap="round"
      />
      {/* Enlarged cognitive demand dot */}
      <circle cx="12" cy="17.6" r="1.5" fill="currentColor" />
    </svg>
  );
}