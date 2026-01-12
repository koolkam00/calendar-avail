'use client';

import { cn } from '@/lib/utils';
import { COLORS } from '@/lib/calendar-view/constants';

interface CalendarLegendProps {
  className?: string;
}

export function CalendarLegend({ className }: CalendarLegendProps) {
  return (
    <div className={cn('flex items-center gap-4 text-xs', className)}>
      <div className="flex items-center gap-1.5">
        <div
          className={cn(
            'h-3 w-3 rounded-sm border',
            COLORS.busy.bg,
            COLORS.busy.border
          )}
        />
        <span className="text-gray-600">Busy</span>
      </div>
      <div className="flex items-center gap-1.5">
        <div
          className={cn(
            'h-3 w-3 rounded-sm border',
            COLORS.candidate.bg,
            COLORS.candidate.border
          )}
        />
        <span className="text-gray-600">Available</span>
      </div>
      <div className="flex items-center gap-1.5">
        <div className={cn('h-3 w-3 rounded-sm', COLORS.nonWorkDay.bg, 'border border-gray-200')} />
        <span className="text-gray-600">Non-work day</span>
      </div>
    </div>
  );
}
