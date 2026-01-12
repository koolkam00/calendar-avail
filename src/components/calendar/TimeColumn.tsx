'use client';

import { cn } from '@/lib/utils';
import { formatHour, getHoursArray } from '@/lib/calendar-view/utils';
import { HOUR_HEIGHT_PX, TIME_COLUMN_WIDTH_PX } from '@/lib/calendar-view/constants';

interface TimeColumnProps {
  workStart: string;
  workEnd: string;
  className?: string;
}

export function TimeColumn({ workStart, workEnd, className }: TimeColumnProps) {
  const hours = getHoursArray(workStart, workEnd);

  return (
    <div
      className={cn('flex-shrink-0 border-r border-gray-200', className)}
      style={{ width: TIME_COLUMN_WIDTH_PX }}
    >
      {hours.map((hour, index) => (
        <div
          key={hour}
          className={cn(
            'relative flex items-start justify-end pr-2 text-xs text-gray-500',
            index === 0 && 'pt-0'
          )}
          style={{ height: HOUR_HEIGHT_PX }}
        >
          <span className="-mt-2 select-none">{formatHour(hour)}</span>
        </div>
      ))}
    </div>
  );
}
