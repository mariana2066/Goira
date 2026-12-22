/** Decorative picture: friends meeting on one route at sunset. */
export function Artwork() {
  return (
    <svg className="artwork" viewBox="0 0 560 640" preserveAspectRatio="xMidYMid slice" aria-hidden focusable="false">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor="#7b2ff7" />
          <stop offset="0.55" stopColor="#ff7ac6" />
          <stop offset="1" stopColor="#ff8a1f" />
        </linearGradient>
      </defs>
      <rect width="560" height="640" fill="url(#sky)" />
      <circle cx="392" cy="236" r="76" fill="#ffe9d1" />
      <path d="M0 372 L112 260 L196 340 L300 214 L420 352 L492 292 L560 356 V640 H0Z" fill="#5616b8" />
      <path d="M0 448 C120 384 220 452 332 412 S500 384 560 420 V640 H0Z" fill="#431290" />
      <path d="M0 540 C140 484 260 560 380 516 S520 500 560 516 V640 H0Z" fill="#1f0a47" />
      <path d="M72 576 C148 520 96 468 196 456 S316 500 356 440 S330 344 392 312" fill="none" stroke="#fff6ec" strokeWidth="4" strokeDasharray="2 12" strokeLinecap="round" />
      {(
        [
          [72, 576, '#4fe3c1'],
          [196, 456, '#d7f75b'],
          [392, 312, '#ff8a1f'],
        ] as const
      ).map(([x, y, fill]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M0 0 C-8 -16 -24 -26 -24 -44 A24 24 0 1 1 24 -44 C24 -26 8 -16 0 0Z" fill={fill} stroke="#ffffff" strokeWidth="4" />
          <circle cy="-44" r="8" fill="#1c1233" />
        </g>
      ))}
    </svg>
  )
}
