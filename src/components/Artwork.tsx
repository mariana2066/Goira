/** Decorative picture: friends meeting on one route at dawn. */
export function Artwork() {
  return (
    <svg className="artwork" viewBox="0 0 560 640" preserveAspectRatio="xMidYMax slice" aria-hidden focusable="false">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#a99fff" />
          <stop offset="0.5" stopColor="#f3c9f0" />
          <stop offset="0.8" stopColor="#ffd9b8" />
        </linearGradient>
      </defs>
      <rect width="560" height="640" fill="url(#sky)" />
      <circle cx="384" cy="216" r="80" fill="#fff4d6" />
      <path d="M0 372 112 260 196 340 300 214 420 352 492 292 560 356V640H0Z" fill="#9a8df2" />
      <path d="M300 214 264 258 290 250 308 266 338 258Z" fill="#fff" opacity=".85" />
      <path d="M0 448C120 384 220 452 332 412S500 384 560 420V640H0Z" fill="#6f60e6" />
      <path d="M0 540C140 484 260 560 380 516S520 500 560 516V640H0Z" fill="#3c2fa6" />
      <path d="M72 576C148 520 96 468 196 456S316 500 356 440 330 344 392 312" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="1 13" strokeLinecap="round" />
      {(
        [
          [72, 576, '#aee9cf'],
          [196, 456, '#e0f3b4'],
          [392, 312, '#ffb27a'],
        ] as const
      ).map(([x, y, fill]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M0 0C-8-16-26-26-26-46A26 26 0 1 1 26-46C26-26 8-16 0 0Z" fill={fill} stroke="#fff" strokeWidth="4" />
          <path d="M-9-48v1M9-48v1M-9-39c5 7 13 7 18 0" fill="none" stroke="#1b1733" strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  )
}
