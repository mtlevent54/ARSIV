export function IntelLogo({ className = 'h-4 w-auto' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 28"
      fill="none"
      aria-label="Intel"
      className={className}
    >
      <text
        x="2"
        y="21"
        fill="#0068B5"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontWeight="700"
        fontSize="21"
        letterSpacing="-0.8"
      >
        intel
      </text>
      <rect x="6" y="4" width="3.5" height="3.5" fill="#00C7FD" />
    </svg>
  );
}

export function AmdLogo({ className = 'h-4 w-auto' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 88 26"
      fill="none"
      aria-label="AMD"
      className={className}
    >
      <text
        x="2"
        y="20"
        fill="#18181B"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontWeight="800"
        fontSize="20"
        letterSpacing="-0.6"
      >
        AMD
      </text>
      <path d="M64 4H80V20L74 14V10H70L64 4Z" fill="#ED1C24" />
      <path d="M64 12V20H72L68 16H64V12Z" fill="#ED1C24" />
    </svg>
  );
}
