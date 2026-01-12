'use client';

import { cn } from '@/lib/utils';
import { COLORS, MIN_SLOT_HEIGHT_PX } from '@/lib/calendar-view/constants';
import { formatTime } from '@/lib/calendar-view/utils';
import type { CandidateSlot as CandidateSlotType } from '@/lib/calendar-view/types';

interface CandidateSlotProps {
  slot: CandidateSlotType;
  className?: string;
}

export function CandidateSlot({
  slot,
  className,
}: CandidateSlotProps) {
  return (
    <div
      className={cn(
        'absolute rounded-md border px-2 py-1 overflow-hidden',
        'text-xs font-medium truncate',
        COLORS.candidate.bg,
        COLORS.candidate.border,
        COLORS.candidate.text,
        className
      )}
      style={{
        top: `${slot.topPercent}%`,
        height: `max(${slot.heightPercent}%, ${MIN_SLOT_HEIGHT_PX}px)`,
        left: '2px',
        right: '2px',
        width: 'calc(100% - 4px)',
      }}
      title={`${formatTime(slot.startTime)} - ${formatTime(slot.endTime)}`}
    >
      <span className="block truncate">
        {formatTime(slot.startTime)}
      </span>
    </div>
  );
}
