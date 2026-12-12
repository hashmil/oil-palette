// SF Symbol-like line icons, drawn by hand (same paths as the plain-JS app).
const PATHS = {
  tube: (
    <>
      <path d="M7 3h8v4l-1 2v9a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2V9L7 7z" />
      <path d="M7 7h8" />
    </>
  ),
  save: (
    <>
      <path d="M11 3v11M6.5 9.5 11 14l4.5-4.5" />
      <path d="M4 15v2.5A1.5 1.5 0 0 0 5.5 19h11a1.5 1.5 0 0 0 1.5-1.5V15" />
    </>
  ),
  load: (
    <>
      <path d="M11 14V3M6.5 7.5 11 3l4.5 4.5" />
      <path d="M4 15v2.5A1.5 1.5 0 0 0 5.5 19h11a1.5 1.5 0 0 0 1.5-1.5V15" />
    </>
  ),
  copy: (
    <>
      <rect x="7" y="7" width="11" height="12" rx="2.5" />
      <path d="M15 7V5.5A2.5 2.5 0 0 0 12.5 3h-6A2.5 2.5 0 0 0 4 5.5v7A2.5 2.5 0 0 0 6.5 15H7" />
    </>
  ),
  close: <path d="M6 6l10 10M16 6 6 16" />,
  check: <path d="M5 11.5l4 4L17 7" />,
  more: (
    <>
      <circle cx="5" cy="11" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="11" cy="11" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="17" cy="11" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  minus: <path d="M6 11h10" />,
  // a palette knife scraping
  scrape: (
    <>
      <path d="M3 17.5h9" />
      <path d="M8.5 14 17 5.5a1.8 1.8 0 0 1 2.5 2.5L11 16.5z" />
    </>
  ),
  reset: (
    <>
      <path d="M4.5 6.5v4h4" />
      <path d="M5 10.5A6.5 6.5 0 1 1 6.6 16" />
    </>
  ),
  plus: <path d="M6 11h10M11 6v10" />,
  arrow: <path d="M8.5 5.5 14 11l-5.5 5.5" />,
  updown: <path d="M7.5 8 11 4.5 14.5 8M7.5 14l3.5 3.5 3.5-3.5" />,
};

export function Icon({
  name,
  size = 22,
}: {
  name: keyof typeof PATHS;
  size?: number;
}) {
  return (
    <svg
      className="icon"
      viewBox="0 0 22 22"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[name]}
    </svg>
  );
}
