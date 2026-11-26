export function BrandMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="32"
        height="32"
        rx="8"
        className="fill-blue-600/10 stroke-blue-500/50"
        strokeWidth="1.5"
      />
      <path
        d="M10.5 25.5V10.5L25.5 25.5V10.5"
        stroke="url(#nikan-brand-grad)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="25.5" cy="10.5" r="2" className="fill-sky-400" />
      <defs>
        <linearGradient id="nikan-brand-grad" x1="10.5" y1="10.5" x2="25.5" y2="25.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38BDF8" />
          <stop offset="1" stopColor="#2563EB" />
        </linearGradient>
      </defs>
    </svg>
  );
}
