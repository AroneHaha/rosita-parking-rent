// Logo option 10: a "P" whose stem turns into an arrow.
export function LogoMark({ size = 48 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 6h10a8 8 0 0 1 0 16H12M12 6v28a5 5 0 0 0 5 5h22M33 33l6 6-6 6" />
    </svg>
  );
}

export function Logo() {
  return (
    <div className="flex flex-col items-center gap-2 text-primary">
      <LogoMark />
      <span className="text-2xl font-bold">Rosita Parking</span>
    </div>
  );
}
