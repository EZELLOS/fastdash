import React from 'react';
import { cn } from '@/lib/utils';

interface FastflowLogoProps {
  compact?: boolean;
  size?: 'md' | 'lg';
  customLogoUrl?: string;
  customName?: string;
  className?: string;
}

export const FastflowLogo: React.FC<FastflowLogoProps> = ({
  compact = false,
  size = 'md',
  customLogoUrl,
  customName,
  className,
}) => {
  const isLg = size === 'lg';
  const showCustomName = customName && customName.trim().toLowerCase() !== 'fastflow';
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      {/* Geometric Fastflow Emblem or Custom Uploaded Logo */}
      {customLogoUrl ? (
        <img
          src={customLogoUrl}
          alt={customName || 'Fastflow'}
          className={cn(
            'object-cover border border-[#ECE9F3] bg-white shrink-0 shadow-xs',
            isLg ? 'w-11 h-11 rounded-[14px]' : 'w-9 h-9 rounded-[11px]'
          )}
        />
      ) : (
        <div
          className={cn(
            'bg-gradient-primary rounded-[11px] flex items-center justify-center shrink-0 shadow-purple-glow',
            isLg ? 'w-11 h-11 rounded-[14px]' : 'w-9 h-9'
          )}
        >
          <svg
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={isLg ? 'w-6 h-6' : 'w-5 h-5'}
          >
            {/* Sleek forward-motion flow bars + bolt accent */}
            <path
              d="M5 8.5H20.5C21.6 8.5 22.3 9.7 21.7 10.6L19.6 13.8H11.2L8.4 18.2H5.8C4.8 18.2 4.2 17.1 4.7 16.2L7.2 12.2H5C4.2 12.2 3.5 11.5 3.5 10.7V10C3.5 9.2 4.2 8.5 5 8.5Z"
              fill="white"
            />
            <path
              d="M12.5 15.8H22.5C23.5 15.8 24.1 16.9 23.5 17.8L20.4 22.4C20 23 19.3 23.3 18.6 23.3H10.5C9.5 23.3 8.9 22.2 9.5 21.3L12.5 15.8Z"
              fill="#C7B7F5"
            />
          </svg>
        </div>
      )}

      {/* Bold FASTFLOW Wordmark or Custom Brand Name */}
      {!compact && (
        showCustomName ? (
          <span
            className={cn(
              'font-black tracking-tight leading-none text-[#28243A] truncate max-w-[155px]',
              isLg ? 'text-[24px]' : 'text-[18px]'
            )}
          >
            {customName}
          </span>
        ) : (
          <span
            className={cn(
              'font-black tracking-tight leading-none flex items-baseline',
              isLg ? 'text-[28px]' : 'text-[20px]'
            )}
          >
            <span className="text-[#28243A]">FAST</span>
            <span
              style={{
                backgroundImage: 'linear-gradient(135deg, #402D7F 0%, #7C5CE0 100%)',
              }}
              className="bg-clip-text text-transparent"
            >
              FLOW
            </span>
          </span>
        )
      )}
    </div>
  );
};
