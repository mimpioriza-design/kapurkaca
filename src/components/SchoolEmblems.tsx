import type { EmblemStyle } from '../types/admin';

interface SchoolEmblemProps {
  style: EmblemStyle;
  size?: number;
  className?: string;
}

export function SchoolEmblemSvg({ style, size = 68, className = '' }: SchoolEmblemProps) {
  if (style === 'yayasan') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Logo Yayasan Pendidikan"
      >
        <circle cx="40" cy="40" r="36" stroke="#1E3A8A" strokeWidth="2.8" fill="#EFF6FF" />
        <circle cx="40" cy="40" r="30" stroke="#1D4ED8" strokeWidth="1.2" strokeDasharray="3 2" />
        <path d="M40 16L45 26H56L47 32L50 43L40 36L30 43L33 32L24 26H35L40 16Z" fill="#1D4ED8" />
        <path
          d="M22 48C27 45 34 45 40 49C46 45 53 45 58 48V60C53 57 46 57 40 61C34 57 27 57 22 60V48Z"
          fill="#FFFFFF"
          stroke="#1E3A8A"
          strokeWidth="2"
        />
        <line x1="40" y1="49" x2="40" y2="61" stroke="#1E3A8A" strokeWidth="1.8" />
      </svg>
    );
  }

  if (style === 'pendidikan') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Logo Instansi Pendidikan"
      >
        <path
          d="M40 6L68 18V41C68 57.5 55.8 68.8 40 74C24.2 68.8 12 57.5 12 41V18L40 6Z"
          fill="#EFF6FF"
          stroke="#1E3A8A"
          strokeWidth="2.8"
        />
        <path
          d="M40 13L61 22V40C61 52.8 51.8 61.8 40 66C28.2 61.8 19 52.8 19 40V22L40 13Z"
          fill="#FFFFFF"
          stroke="#2563EB"
          strokeWidth="1.2"
        />
        <path d="M40 21L43.5 30H53L45.3 35.5L48.2 44.5L40 39L31.8 44.5L34.7 35.5L27 30H36.5L40 21Z" fill="#1D4ED8" />
        <rect x="28" y="49" width="24" height="4" rx="2" fill="#1E3A8A" />
        <rect x="33" y="56" width="14" height="3" rx="1.5" fill="#2563EB" />
      </svg>
    );
  }

  // Default: 'nusantara'
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logo Satuan Pendidikan"
    >
      <polygon
        points="40,5 70,22 70,56 40,74 10,56 10,22"
        fill="#EFF6FF"
        stroke="#1E3A8A"
        strokeWidth="2.8"
      />
      <polygon
        points="40,12 63,25 63,53 40,67 17,53 17,25"
        fill="#FFFFFF"
        stroke="#2563EB"
        strokeWidth="1.2"
      />
      <path d="M40 20V54" stroke="#1D4ED8" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M40 20C36 24 36 30 40 34C44 30 44 24 40 20Z" fill="#2563EB" />
      <path
        d="M23 41C29 38 35 39 40 43C45 39 51 38 57 41V53C51 50 45 51 40 55C35 51 29 50 23 53V41Z"
        fill="#DBEAFE"
        stroke="#1E3A8A"
        strokeWidth="2"
      />
      <circle cx="40" cy="18" r="2.5" fill="#1E3A8A" />
    </svg>
  );
}

export function getEmblemDataUrl(style: EmblemStyle): string {
  const svgs: Record<EmblemStyle, string> = {
    nusantara: `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><polygon points="40,5 70,22 70,56 40,74 10,56 10,22" fill="#EFF6FF" stroke="#1E3A8A" stroke-width="2.8"/><polygon points="40,12 63,25 63,53 40,67 17,53 17,25" fill="#FFFFFF" stroke="#2563EB" stroke-width="1.2"/><path d="M40 20V54" stroke="#1D4ED8" stroke-width="2.4"/><path d="M40 20C36 24 36 30 40 34C44 30 44 24 40 20Z" fill="#2563EB"/><path d="M23 41C29 38 35 39 40 43C45 39 51 38 57 41V53C51 50 45 51 40 55C35 51 29 50 23 53V41Z" fill="#DBEAFE" stroke="#1E3A8A" stroke-width="2"/></svg>`,
    yayasan: `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><circle cx="40" cy="40" r="36" stroke="#1E3A8A" stroke-width="2.8" fill="#EFF6FF"/><path d="M40 16L45 26H56L47 32L50 43L40 36L30 43L33 32L24 26H35L40 16Z" fill="#1D4ED8"/><path d="M22 48C27 45 34 45 40 49C46 45 53 45 58 48V60C53 57 46 57 40 61C34 57 27 57 22 60V48Z" fill="#FFFFFF" stroke="#1E3A8A" stroke-width="2"/></svg>`,
    pendidikan: `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><path d="M40 6L68 18V41C68 57.5 55.8 68.8 40 74C24.2 68.8 12 57.5 12 41V18L40 6Z" fill="#EFF6FF" stroke="#1E3A8A" stroke-width="2.8"/><path d="M40 21L43.5 30H53L45.3 35.5L48.2 44.5L40 39L31.8 44.5L34.7 35.5L27 30H36.5L40 21Z" fill="#1D4ED8"/><rect x="28" y="49" width="24" height="4" rx="2" fill="#1E3A8A"/></svg>`,
  };
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgs[style])}`;
}
