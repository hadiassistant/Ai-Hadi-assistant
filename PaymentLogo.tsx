import React from 'react';
import { PaymentProvider } from '../types';

export const PaymentLogo: React.FC<{ provider: PaymentProvider; className?: string }> = ({
  provider,
  className = 'w-8 h-8',
}) => {
  switch (provider) {
    case 'bkash':
      return (
        <div
          className={`${className} rounded-lg bg-[#E2136E] flex items-center justify-center shrink-0 shadow-sm`}
          title="bKash"
        >
          <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
            <path d="M8 7l10 8-4 10-6-18z" fill="#ffffff" />
            <path d="M18 15l7-4-3 10-4-6z" fill="#ffd6e7" />
          </svg>
        </div>
      );
    case 'nagad':
      return (
        <div
          className={`${className} rounded-lg bg-gradient-to-br from-[#F7941D] to-[#ED1C24] flex items-center justify-center shrink-0 shadow-sm`}
          title="Nagad"
        >
          <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
            <circle cx="16" cy="16" r="10" stroke="#ffffff" strokeWidth="2.5" />
            <path d="M12 20V12l8 8V12" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      );
    case 'rocket':
      return (
        <div
          className={`${className} rounded-lg bg-[#8C3494] flex items-center justify-center shrink-0 shadow-sm`}
          title="Rocket"
        >
          <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
            <path d="M16 5c4 4 6 9 6 14l-6 4-6-4c0-5 2-10 6-14z" fill="#ffffff" />
            <circle cx="16" cy="15" r="2.5" fill="#8C3494" />
            <path d="M12 23l4 4 4-4" stroke="#ffd8ff" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      );
    case 'binance':
      return (
        <div
          className={`${className} rounded-lg bg-[#181A20] border border-[#F3BA2F]/50 flex items-center justify-center shrink-0 shadow-sm`}
          title="Binance"
        >
          <svg viewBox="0 0 32 32" className="w-5 h-5" fill="#F3BA2F">
            <path d="M16 6l5 5-2.2 2.2L16 10.4l-2.8 2.8L11 11l5-5zm-7.8 7.8L10.4 16l-2.2 2.2L6 16l2.2-2.2zm15.6 0L26 16l-2.2 2.2-2.2-2.2 2.2-2.2zM16 13.5l2.5 2.5-2.5 2.5-2.5-2.5 2.5-2.5zm0 8.1l2.8-2.8L21 21l-5 5-5-5 2.2-2.2 2.8 2.8z" />
          </svg>
        </div>
      );
    case 'upay':
      return (
        <div
          className={`${className} rounded-lg bg-[#0055A5] flex items-center justify-center shrink-0 shadow-sm`}
          title="Upay"
        >
          <span className="text-[11px] font-extrabold text-[#FFD200]">up</span>
        </div>
      );
    default:
      return (
        <div
          className={`${className} rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0`}
          title="Payment"
        >
          <span className="text-xs font-bold text-amber-400">৳</span>
        </div>
      );
  }
};
