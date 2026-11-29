import { AnyCategory } from '../types/pc';

interface CategoryLogoProps {
  category: AnyCategory;
  className?: string;
}

export function CategoryLogo({ category, className = 'w-8 h-8' }: CategoryLogoProps) {
  switch (category) {
    case 'cpu':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="cpuDie" x1="8" y1="8" x2="32" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>
          {/* Gold Pins */}
          <path
            d="M14 4v4M20 4v4M26 4v4M14 32v4M20 32v4M26 32v4M4 14h4M4 20h4M4 26h4M32 14h4M32 20h4M32 26h4"
            stroke="#F59E0B"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Substrate */}
          <rect x="7" y="7" width="26" height="26" rx="5" fill="#10B981" stroke="#047857" strokeWidth="1.4" />
          {/* IHS Heatspreader */}
          <rect x="11.5" y="11.5" width="17" height="17" rx="3" fill="url(#cpuDie)" stroke="#BAE6FD" strokeWidth="1.2" />
          {/* Core Circuit */}
          <rect x="16" y="16" width="8" height="8" rx="1.5" fill="#F8FAFC" fillOpacity="0.9" />
          <circle cx="20" cy="20" r="2" fill="#1D4ED8" />
        </svg>
      );

    case 'motherboard':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="mbBoard" x1="5" y1="5" x2="35" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <rect x="5" y="5" width="30" height="30" rx="4.5" fill="url(#mbBoard)" stroke="#38BDF8" strokeWidth="1.5" />
          {/* VRM Heatsink */}
          <rect x="8" y="8" width="5" height="15" rx="1.5" fill="#EF4444" />
          {/* CPU Socket */}
          <rect x="15" y="9" width="11" height="11" rx="2" fill="#3B82F6" stroke="#93C5FD" strokeWidth="1.1" />
          <rect x="18" y="12" width="5" height="5" rx="1" fill="#FBBF24" />
          {/* RAM Slots */}
          <path d="M29.5 9v12M32 9v12" stroke="#10B981" strokeWidth="2" strokeLinecap="round" />
          {/* PCIe x16 Slot */}
          <rect x="9" y="26" width="16" height="3" rx="1" fill="#F59E0B" />
          {/* Chipset Heatsink */}
          <rect x="27" y="25" width="5.5" height="6" rx="1.2" fill="#8B5CF6" />
          {/* CMOS */}
          <circle cx="11.5" cy="31.5" r="2" fill="#E2E8F0" />
        </svg>
      );

    case 'ram':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="ramRgb" x1="6" y1="8" x2="34" y2="14" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EC4899" />
              <stop offset="50%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>
          {/* Module 1 */}
          <rect x="4.5" y="9" width="31" height="10" rx="2.5" fill="#1E1B4B" stroke="#8B5CF6" strokeWidth="1.3" />
          <rect x="6" y="10" width="28" height="3" rx="1.2" fill="url(#ramRgb)" />
          <path d="M8 21h4M14 21h4M20 21h5M27 21h5" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
          {/* Module 2 */}
          <rect x="4.5" y="23" width="31" height="9" rx="2.5" fill="#312E81" stroke="#38BDF8" strokeWidth="1.3" />
          <rect x="6" y="24" width="28" height="2.6" rx="1" fill="url(#ramRgb)" />
          <path d="M8 34h4M14 34h4M20 34h5M27 34h5" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'gpu':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="gpuShroud" x1="4" y1="10" x2="36" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
          </defs>
          {/* I/O Bracket */}
          <path d="M5 9v22" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" />
          {/* Shroud */}
          <rect x="7" y="11" width="29" height="16" rx="3" fill="url(#gpuShroud)" stroke="#F97316" strokeWidth="1.5" />
          {/* Accent Strip */}
          <rect x="9" y="12.5" width="25" height="2.2" rx="1" fill="#F97316" />
          {/* Dual Fans */}
          <circle cx="15.5" cy="20.5" r="5" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.4" />
          <circle cx="15.5" cy="20.5" r="1.8" fill="#38BDF8" />
          <circle cx="27.5" cy="20.5" r="5" fill="#0F172A" stroke="#EC4899" strokeWidth="1.4" />
          <circle cx="27.5" cy="20.5" r="1.8" fill="#EC4899" />
          {/* PCIe Gold Finger */}
          <rect x="11" y="28" width="14" height="3" rx="0.8" fill="#FBBF24" />
        </svg>
      );

    case 'storage':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="ssdStick" x1="8" y1="5" x2="32" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
          </defs>
          <rect x="10" y="4.5" width="20" height="31" rx="3" fill="url(#ssdStick)" stroke="#F59E0B" strokeWidth="1.5" />
          {/* M.2 Pins */}
          <path d="M13 35.5h4M19 35.5h8" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" />
          {/* Label Sticker */}
          <rect x="13" y="8" width="14" height="12" rx="2" fill="#F59E0B" />
          <path d="M15.5 12h9M15.5 15.5h6" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
          {/* NAND Chips */}
          <rect x="13" y="22.5" width="6" height="6" rx="1" fill="#38BDF8" />
          <rect x="21" y="22.5" width="6" height="6" rx="1" fill="#10B981" />
        </svg>
      );

    case 'psu':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="psuBox" x1="5" y1="8" x2="35" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#18181B" />
              <stop offset="100%" stopColor="#27272A" />
            </linearGradient>
          </defs>
          <rect x="5" y="8" width="30" height="24" rx="4" fill="url(#psuBox)" stroke="#10B981" strokeWidth="1.5" />
          {/* Fan Grille */}
          <circle cx="16.5" cy="20" r="8.5" fill="#09090B" stroke="#34D399" strokeWidth="1.5" />
          <circle cx="16.5" cy="20" r="3" fill="#10B981" />
          {/* Lightning Badge & Modular Ports */}
          <path d="M29.5 11.5l-2.5 5h3l-2 4.5" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="27" y="24" width="5" height="4" rx="1" fill="#3B82F6" />
        </svg>
      );

    case 'cooler':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="coolerRad" x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#06B6D4" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
          </defs>
          {/* Radiator Frame */}
          <rect x="5" y="8" width="30" height="19" rx="3.5" fill="#0F172A" stroke="url(#coolerRad)" strokeWidth="1.6" />
          {/* Dual RGB Fans */}
          <circle cx="13.5" cy="17.5" r="6" fill="#1E293B" stroke="#22D3EE" strokeWidth="1.6" />
          <circle cx="13.5" cy="17.5" r="2.2" fill="#22D3EE" />
          <circle cx="26.5" cy="17.5" r="6" fill="#1E293B" stroke="#60A5FA" strokeWidth="1.6" />
          <circle cx="26.5" cy="17.5" r="2.2" fill="#60A5FA" />
          {/* Tubes & Copper Block */}
          <path d="M12 27v4c0 2 2 3 4 3h8c2 0 4-1 4-3v-4" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="34" r="3.2" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="1" />
        </svg>
      );

    case 'case':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="caseGlass" x1="10" y1="6" x2="30" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#312E81" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          {/* Case Frame */}
          <rect x="9" y="4.5" width="22" height="31" rx="3.5" fill="url(#caseGlass)" stroke="#A855F7" strokeWidth="1.5" />
          {/* Front RGB Fans */}
          <circle cx="14.5" cy="11.5" r="3" fill="#09090B" stroke="#EC4899" strokeWidth="1.5" />
          <circle cx="14.5" cy="19.5" r="3" fill="#09090B" stroke="#8B5CF6" strokeWidth="1.5" />
          <circle cx="14.5" cy="27.5" r="3" fill="#09090B" stroke="#06B6D4" strokeWidth="1.5" />
          {/* Tempered Glass Interior */}
          <rect x="20" y="8.5" width="8.5" height="23" rx="1.5" fill="#1E293B" stroke="#38BDF8" strokeWidth="1" strokeOpacity="0.6" />
          <rect x="21.5" y="17" width="5.5" height="2.2" rx="0.8" fill="#F97316" />
          {/* Case Feet */}
          <path d="M11 36.5h4M25 36.5h4" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'monitor':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="monScreen" x1="5" y1="6" x2="35" y2="26" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="55%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
          </defs>
          <rect x="4" y="6" width="32" height="21" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
          <rect x="6.5" y="8.5" width="27" height="16" rx="1.5" fill="url(#monScreen)" />
          <path d="M10 21l6-6 5 4 8-7" stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M17 27v5M23 27v5" stroke="#64748B" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12 33.5h16" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'gaming-gear':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="ggPad" x1="5" y1="12" x2="35" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
          </defs>
          <path d="M9 13h22c3.5 0 6 3 5.5 7l-1.5 8c-.4 2.5-2.5 4-4.8 4-2 0-3.5-1.2-4.6-3l-1.6-2.5h-8l-1.6 2.5c-1.1 1.8-2.6 3-4.6 3-2.3 0-4.4-1.5-4.8-4L3.5 20C3 16 5.5 13 9 13Z" fill="url(#ggPad)" stroke="#1E1B4B" strokeWidth="1.4" />
          <path d="M10 20h6M13 17v6" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="26.5" cy="18" r="1.7" fill="#38BDF8" />
          <circle cx="30" cy="21" r="1.7" fill="#4ADE80" />
          <circle cx="26.5" cy="24" r="1.7" fill="#FB7185" />
          <circle cx="23" cy="21" r="1.7" fill="#FBBF24" />
        </svg>
      );

    case 'gaming-furniture':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M14 6h12l2 14H12L14 6Z" fill="#1E293B" stroke="#EF4444" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="17" y="8.5" width="6" height="3" rx="1" fill="#EF4444" />
          <rect x="11" y="20" width="18" height="5" rx="2" fill="#0F172A" stroke="#F97316" strokeWidth="1.4" />
          <path d="M9 17v6M31 17v6" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M20 25v6M20 31l-7 3.5M20 31l7 3.5" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="13" cy="35" r="1.5" fill="#EF4444" />
          <circle cx="27" cy="35" r="1.5" fill="#EF4444" />
        </svg>
      );

    case 'accessories':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="7" width="13" height="26" rx="3" fill="#0F172A" stroke="#10B981" strokeWidth="1.5" />
          <circle cx="12.5" cy="14" r="2.5" fill="#10B981" />
          <path d="M9.5 22h6M9.5 26h6" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="22" y="10" width="12" height="20" rx="3" fill="#1E293B" stroke="#F59E0B" strokeWidth="1.5" />
          <path d="M26 6v4M30 6v4M28 16v8" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'keyboard':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="11" width="32" height="18" rx="3.5" fill="#1E293B" stroke="#8B5CF6" strokeWidth="1.5" />
          <path d="M8 15.5h3M13.5 15.5h3M19 15.5h3M24.5 15.5h3M30 15.5h2" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M8 20h4M14.5 20h3M20 20h3M25.5 20h6.5" stroke="#EC4899" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M8 24.5h3M13.5 24.5h13M29 24.5h3" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'mouse':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect x="11.5" y="5" width="17" height="30" rx="8.5" fill="#0F172A" stroke="#06B6D4" strokeWidth="1.6" />
          <path d="M11.5 17h17M20 5v12" stroke="#334155" strokeWidth="1.4" />
          <rect x="18.5" y="9" width="3" height="5.5" rx="1.5" fill="#EC4899" />
          <path d="M15 26c1.5 2.5 8.5 2.5 10 0" stroke="#22D3EE" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'headset':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M8 22v-3a12 12 0 0 1 24 0v3" stroke="#6366F1" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="5.5" y="19" width="6" height="11" rx="3" fill="#0F172A" stroke="#EC4899" strokeWidth="1.6" />
          <rect x="28.5" y="19" width="6" height="11" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.6" />
          <path d="M10 30c1.5 3.5 5 4.5 9 4.5" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
          <circle cx="20.5" cy="34.5" r="1.8" fill="#F59E0B" />
        </svg>
      );

    case 'mousepad':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="mpGrad" x1="4" y1="10" x2="36" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0EA5E9" />
              <stop offset="50%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
          </defs>
          <rect x="4" y="9" width="32" height="22" rx="4" fill="#1E293B" stroke="url(#mpGrad)" strokeWidth="2" />
          <path d="M9 24c4-6 10-8 16-4s6-2 6-6" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          <circle cx="28" cy="23" r="3" fill="#EC4899" fillOpacity="0.85" />
        </svg>
      );

    case 'headset-stand':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M12 8h16" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
          <path d="M20 8v23" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
          <rect x="10" y="30" width="20" height="5" rx="2.5" fill="#0F172A" stroke="#A855F7" strokeWidth="1.5" />
          <path d="M13 32.5h14" stroke="#EC4899" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'microphone':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect x="14.5" y="5.5" width="11" height="17" rx="5.5" fill="#1E293B" stroke="#F43F5E" strokeWidth="1.6" />
          <path d="M17 11h6M17 14.5h6M17 18h6" stroke="#FDA4AF" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M10.5 18a9.5 9.5 0 0 0 19 0" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          <path d="M20 27.5V34M13.5 34.5h13" stroke="#64748B" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'wireless-adapter':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M10 15a14 14 0 0 1 20 0M14 19.5a8.5 8.5 0 0 1 12 0" stroke="#06B6D4" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="20" cy="23.5" r="2.2" fill="#3B82F6" />
          <rect x="12" y="27.5" width="16" height="7" rx="2" fill="#0F172A" stroke="#10B981" strokeWidth="1.5" />
          <circle cx="16" cy="31" r="1.2" fill="#10B981" />
          <circle cx="20" cy="31" r="1.2" fill="#38BDF8" />
        </svg>
      );

    case 'hdd':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect x="7" y="5" width="26" height="30" rx="3.5" fill="#1E293B" stroke="#60A5FA" strokeWidth="1.5" />
          <circle cx="20" cy="17" r="7.5" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.6" />
          <circle cx="20" cy="17" r="2.5" fill="#F59E0B" />
          <path d="M20 17l5 7" stroke="#E2E8F0" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="11" y="29" width="18" height="3" rx="1" fill="#10B981" />
        </svg>
      );

    case 'external-drive':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect x="9" y="6" width="22" height="26" rx="4" fill="#0F172A" stroke="#F97316" strokeWidth="1.6" />
          <rect x="12" y="10" width="16" height="12" rx="2" fill="#F97316" fillOpacity="0.2" stroke="#FB923C" strokeWidth="1.2" />
          <circle cx="20" cy="27" r="1.8" fill="#4ADE80" />
          <path d="M20 32v4M17 35.5h6" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'case-fan':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="6" width="28" height="28" rx="5" fill="#0F172A" stroke="#22D3EE" strokeWidth="1.6" />
          <circle cx="20" cy="20" r="9.5" stroke="#A855F7" strokeWidth="1.6" />
          <path d="M20 11c2.5 2.5 2.5 6 0 9M29 20c-2.5 2.5-6 2.5-9 0M20 29c-2.5-2.5-2.5-6 0-9M11 20c2.5-2.5 6-2.5 9 0" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="20" r="2.8" fill="#EC4899" />
        </svg>
      );

    case 'ups':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect x="9" y="5" width="22" height="30" rx="3.5" fill="#18181B" stroke="#F59E0B" strokeWidth="1.6" />
          <rect x="13" y="9" width="14" height="7" rx="1.5" fill="#0F172A" stroke="#22D3EE" strokeWidth="1.2" />
          <path d="M21 18.5l-3.5 5.5h3.5l-2 5" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="14.5" cy="30.5" r="1.4" fill="#4ADE80" />
          <circle cx="25.5" cy="30.5" r="1.4" fill="#4ADE80" />
        </svg>
      );

    case 'os':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="6" width="13" height="13" rx="2" fill="#0EA5E9" />
          <rect x="21" y="6" width="13" height="13" rx="2" fill="#10B981" />
          <rect x="6" y="21" width="13" height="13" rx="2" fill="#3B82F6" />
          <rect x="21" y="21" width="13" height="13" rx="2" fill="#F59E0B" />
        </svg>
      );
  }
}
