export function BrandLogo({ onClick }) {
  return (
    <button type="button" className="brand-logo" onClick={onClick} aria-label="GTA Tracker — Início">
      <svg className="brand-logo__mark" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="gtLogoBg" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#210d3c" />
            <stop offset="100%" stopColor="#0b0518" />
          </linearGradient>
          <linearGradient id="gtLogoVice" x1="8" y1="10" x2="56" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffd166" />
            <stop offset="45%" stopColor="#ff6b57" />
            <stop offset="76%" stopColor="#ff2e93" />
            <stop offset="100%" stopColor="#00e5ff" />
          </linearGradient>
          <linearGradient id="gtSun" x1="32" y1="12" x2="32" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffd166" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#ff2e93" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#gtLogoBg)" stroke="url(#gtLogoVice)" strokeWidth="2.4" />
        <circle cx="32" cy="30" r="18" fill="url(#gtSun)" />
        <line x1="15" y1="35" x2="49" y2="35" stroke="#0d061c" strokeWidth="2" opacity="0.65" />
        <line x1="17" y1="40" x2="47" y2="40" stroke="#0d061c" strokeWidth="2.2" opacity="0.7" />
        <path
          d="M15.5 18.5H23.2L29.6 38.4L36 18.5H43.4L33.5 46.5H25.7L15.5 18.5ZM45.2 18.5H51.6V46.5H45.2V18.5Z"
          fill="url(#gtLogoVice)"
        />
      </svg>
      <span className="brand-logo__text">
        <span className="brand-logo__title">GTA TRACKER</span>
        <span className="brand-logo__sub">Leonida • Guia VI</span>
      </span>
    </button>
  );
}
