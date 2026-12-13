interface WikiLogoProps {
  className?: string;
}

export function WikiLogo({ className = 'w-8 h-8' }: WikiLogoProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="20"
        cy="20"
        r="17"
        stroke="var(--wiki-text)"
        strokeWidth="1.25"
        fill="var(--wiki-surface-alt)"
      />
      <ellipse
        cx="20"
        cy="20"
        rx="8.5"
        ry="17"
        stroke="var(--wiki-border-strong)"
        strokeWidth="1"
      />
      <path
        d="M3.5 15.5H36.5M3.5 24.5H36.5"
        stroke="var(--wiki-border-strong)"
        strokeWidth="1"
      />
      <path
        d="M12.5 26.5V13.5L20 22.5L27.5 13.5V26.5"
        stroke="var(--wiki-text)"
        strokeWidth="1.75"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}
