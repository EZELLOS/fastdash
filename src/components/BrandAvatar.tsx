import React from 'react';
import { cn } from '@/lib/utils';
import type { Client } from '@/types/agency';

interface BrandAvatarProps {
  client?: Pick<Client, 'brandName' | 'logoUrl' | 'logoColor'> | null;
  fallbackName?: string;
  fallbackColor?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'w-6 h-6 rounded-[7px] text-[10px]',
  sm: 'w-7 h-7 rounded-[8px] text-[11px]',
  md: 'w-9 h-9 rounded-[10px] text-[12px]',
  lg: 'w-11 h-11 rounded-[12px] text-[14px]',
};

/**
 * Unified Brand Logo component that always pulls `logoUrl` & `logoColor`
 * directly from the centralized Client record in `db.clients`.
 */
export const BrandAvatar: React.FC<BrandAvatarProps> = ({
  client,
  fallbackName = 'FF',
  fallbackColor = '#402D7F',
  size = 'sm',
  className,
}) => {
  const name = client?.brandName || fallbackName;
  const color = client?.logoColor || fallbackColor;
  const logoUrl = client?.logoUrl;

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={name}
        className={cn(
          'object-cover border border-[#ECE9F3] bg-white shrink-0 shadow-2xs',
          SIZE_CLASSES[size],
          className
        )}
      />
    );
  }

  return (
    <span
      style={{ backgroundColor: color }}
      className={cn(
        'text-white font-bold inline-flex items-center justify-center shrink-0 shadow-2xs select-none',
        SIZE_CLASSES[size],
        className
      )}
    >
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
};
