'use client';

import { cn } from '@/lib/utils';
import { COLORS, MIN_SLOT_HEIGHT_PX } from '@/lib/calendar-view/constants';
import type { BusyBlock as BusyBlockType } from '@/lib/calendar-view/types';

interface BusyBlockProps {
  block: BusyBlockType;
  className?: string;
}

export function BusyBlock({ block, className }: BusyBlockProps) {
  // Calculate width and left position for overlapping events
  const width = block.totalColumns
    ? `calc(${100 / block.totalColumns}% - 2px)`
    : 'calc(100% - 4px)';
  const left = block.columnIndex !== undefined && block.totalColumns
    ? `calc(${(block.columnIndex / block.totalColumns) * 100}% + 2px)`
    : '2px';

  return (
    <div
      className={cn(
        'absolute rounded-md border px-2 py-1 overflow-hidden',
        'text-xs font-medium truncate',
        'transition-all duration-150',
        COLORS.busy.bg,
        COLORS.busy.border,
        COLORS.busy.text,
        className
      )}
      style={{
        top: `${block.topPercent}%`,
        height: `max(${block.heightPercent}%, ${MIN_SLOT_HEIGHT_PX}px)`,
        width,
        left,
        right: 'auto',
      }}
      title={`${block.subject}`}
    >
      <span className="block truncate">{block.subject}</span>
    </div>
  );
}
