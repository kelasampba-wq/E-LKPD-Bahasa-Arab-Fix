import React from 'react';

interface Props {
  iconKey?: string;
  className?: string;
}

export const VocabIllustration: React.FC<Props> = ({ iconKey = 'book', className = 'w-14 h-14' }) => {
  switch (iconKey) {
    case 'pen':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#FEF3C7" />
          <path d="M18 46l5-14 21-21 9 9-21 21-14 5z" fill="#F59E0B" stroke="#92400E" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M39 16l9 9" stroke="#92400E" strokeWidth="2.2" />
          <path d="M18 46l7-2-5-5-2 7z" fill="#1E293B" />
        </svg>
      );
    case 'book':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#E0F2FE" />
          <path d="M14 20c8-3 15 0 18 3 3-3 10-6 18-3v25c-8-3-15 0-18 3-3-3-10-6-18-3V20z" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="32" y1="23" x2="32" y2="48" stroke="#0284C7" strokeWidth="2.2" />
          <line x1="18" y1="28" x2="27" y2="28" stroke="#7DD3FC" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="37" y1="28" x2="46" y2="28" stroke="#7DD3FC" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'ruler':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#FEF9C3" />
          <rect x="14" y="23" width="36" height="18" rx="4" transform="rotate(-25 32 32)" fill="#FACC15" stroke="#854D0E" strokeWidth="2.2" />
          <line x1="22" y1="35" x2="25" y2="40" stroke="#854D0E" strokeWidth="2" />
          <line x1="29" y1="32" x2="32" y2="37" stroke="#854D0E" strokeWidth="2" />
          <line x1="36" y1="29" x2="39" y2="34" stroke="#854D0E" strokeWidth="2" />
        </svg>
      );
    case 'eraser':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#FCE7F3" />
          <path d="M16 38l16-16 14 14-12 12H20l-4-10z" fill="#F472B6" stroke="#9D174D" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M24 30l14 14" stroke="#FFFFFF" strokeWidth="2.4" />
        </svg>
      );
    case 'classroom':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#D1FAE5" />
          <rect x="14" y="16" width="36" height="22" rx="3" fill="#065F46" stroke="#047857" strokeWidth="2.5" />
          <line x1="20" y1="24" x2="44" y2="24" stroke="#A7F3D0" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="24" y1="30" x2="40" y2="30" stroke="#A7F3D0" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="20" y="42" width="24" height="6" rx="2" fill="#D97706" />
        </svg>
      );
    case 'library':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#FFEDD5" />
          <rect x="16" y="18" width="8" height="28" rx="2" fill="#FB7185" stroke="#881337" strokeWidth="1.8" />
          <rect x="26" y="15" width="9" height="31" rx="2" fill="#38BDF8" stroke="#0C4A6E" strokeWidth="1.8" />
          <rect x="37" y="20" width="9" height="26" rx="2" fill="#34D399" stroke="#065F46" strokeWidth="1.8" />
          <line x1="13" y1="47" x2="51" y2="47" stroke="#9A3412" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'mosque':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#E0F2FE" />
          <path d="M18 34c0-9 14-14 14-14s14 5 14 14v14H18V34z" fill="#38BDF8" stroke="#0369A1" strokeWidth="2.2" />
          <path d="M27 48v-9a5 5 0 0 1 10 0v9" fill="#FEF3C7" stroke="#0369A1" strokeWidth="2" />
          <circle cx="32" cy="14" r="3" fill="#FBBF24" />
        </svg>
      );
    case 'lab':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#ECFDF5" />
          <path d="M27 16h10v9l10 17a4 4 0 0 1-3.4 6H20.4A4 4 0 0 1 17 42l10-17v-9z" fill="#FFFFFF" stroke="#059669" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M21 39h22l3 5a2 2 0 0 1-1.7 3H19.7A2 2 0 0 1 18 44l3-5z" fill="#34D399" />
          <circle cx="30" cy="31" r="2.2" fill="#0EA5E9" />
        </svg>
      );
    case 'wakeup':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#FEF3C7" />
          <circle cx="32" cy="32" r="11" fill="#FBBF24" stroke="#B45309" strokeWidth="2.2" />
          <line x1="32" y1="14" x2="32" y2="18" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="32" y1="46" x2="32" y2="50" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="14" y1="32" x2="18" y2="32" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="46" y1="32" x2="50" y2="32" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'prayer':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#D1FAE5" />
          <rect x="19" y="15" width="26" height="34" rx="4" fill="#10B981" stroke="#065F46" strokeWidth="2.2" />
          <path d="M24 41V27a8 8 0 0 1 16 0v14" fill="#A7F3D0" stroke="#065F46" strokeWidth="1.8" />
        </svg>
      );
    case 'play':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#FFE4E6" />
          <circle cx="32" cy="32" r="14" fill="#FFFFFF" stroke="#E11D48" strokeWidth="2.4" />
          <polygon points="32,23 39,28 36,36 28,36 25,28" fill="#1E293B" />
        </svg>
      );
    case 'sleep':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#E0E7FF" />
          <path d="M38 18a14 14 0 1 0 10 22 11 11 0 0 1-10-22z" fill="#FDE047" stroke="#4338CA" strokeWidth="2" />
          <circle cx="42" cy="22" r="2" fill="#FDE047" />
        </svg>
      );
    case 'name':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#E0F2FE" />
          <rect x="14" y="20" width="36" height="24" rx="5" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.2" />
          <circle cx="24" cy="32" r="5" fill="#38BDF8" />
          <line x1="33" y1="29" x2="44" y2="29" stroke="#0284C7" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="33" y1="35" x2="42" y2="35" stroke="#93C5FD" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'address':
    case 'map':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#FFEDD5" />
          <path d="M32 15a11 11 0 0 1 11 11c0 9-11 22-11 22S21 35 21 26a11 11 0 0 1 11-11z" fill="#FB923C" stroke="#9A3412" strokeWidth="2.2" />
          <circle cx="32" cy="26" r="4" fill="#FFFFFF" />
        </svg>
      );
    case 'hobby':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#FCE7F3" />
          <path d="M32 16l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L32 39.6l-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5L32 16z" fill="#F472B6" stroke="#9D174D" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'school':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#D1FAE5" />
          <path d="M16 48V28l16-10 16 10v20H16z" fill="#FFFFFF" stroke="#059669" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="27" y="34" width="10" height="14" rx="2" fill="#34D399" />
          <circle cx="32" cy="26" r="3" fill="#FBBF24" />
        </svg>
      );
    case 'greeting':
    case 'friends':
    case 'student':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="16" fill="#E0F2FE" />
          <circle cx="32" cy="25" r="8" fill="#FDBA74" stroke="#9A3412" strokeWidth="2" />
          <path d="M18 48c1-8 7-12 14-12s13 4 14 12" fill="#38BDF8" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
};
