export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="128" height="128" rx="28" fill="#141416" />
      <circle cx="57" cy="57" r="25" stroke="#FFFFFF" strokeWidth="9" />
      <path
        d="M75.5 75.5L96 96"
        stroke="#FFFFFF"
        strokeWidth="9.5"
        strokeLinecap="round"
      />
      <path d="M51.5 47.5L67.5 57L51.5 66.5V47.5Z" fill="#DC2626" />
    </svg>
  );
}
