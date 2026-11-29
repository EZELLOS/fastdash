import React from 'react';
import { createPortal } from 'react-dom';
import { GripVertical } from 'lucide-react';
import type { TouchDragGhost } from '@/lib/useTouchBoardDrag';

export const TouchDragGhostCard: React.FC<{ ghost: TouchDragGhost | null }> = ({ ghost }) => {
  if (!ghost) return null;
  return createPortal(
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        left: 0,
        top: 0,
        width: `${ghost.width}px`,
        transform: `translate3d(${ghost.x}px, ${ghost.y}px, 0) rotate(2deg) scale(1.03)`,
        willChange: 'transform',
      }}
      className="pointer-events-none z-[120] rounded-[14px] bg-white border-2 border-[#402D7F] shadow-[0_22px_44px_-10px_rgba(64,45,127,0.38)] overflow-hidden select-none"
    >
      <div
        style={{ backgroundColor: ghost.accentColor ?? '#402D7F' }}
        className="h-1.5 w-full"
      />
      <div className="p-3 flex items-start gap-2">
        <GripVertical className="w-4 h-4 text-[#402D7F] shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-[#28243A] line-clamp-2 leading-snug">
            {ghost.title}
          </p>
          {ghost.subtitle && (
            <p className="text-[11.5px] text-[#5E5A72] mt-0.5 truncate">{ghost.subtitle}</p>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
