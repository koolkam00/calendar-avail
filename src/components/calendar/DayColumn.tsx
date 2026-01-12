'use client';

import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { COLORS, HOUR_HEIGHT_PX, DAY_HEADER_HEIGHT_PX } from '@/lib/calendar-view/constants';
import { getHoursArray, assignOverlapColumns } from '@/lib/calendar-view/utils';
import { BusyBlock } from './BusyBlock';
import { CandidateSlot } from './CandidateSlot';
import type { DayColumnData } from '@/lib/calendar-view/types';

interface DayColumnProps {
  day: DayColumnData;
  workStart: string;
  workEnd: string;
  className?: string;
}

export function DayColumn({
  day,
  workStart,
  workEnd,
  className,
}: DayColumnProps) {
  const hours = getHoursArray(workStart, workEnd);
  const gridHeight = hours.length * HOUR_HEIGHT_PX;

  // Process overlapping busy blocks
  const processedBusyBlocks = assignOverlapColumns(day.busyBlocks);

  return (
    <div
      className={cn(
        'flex-1 min-w-[100px] border-r border-gray-100 last:border-r-0',
        !day.isWorkDay && COLORS.nonWorkDay.bg,
        className
      )}
    >
      {/* Day Header */}
      <div
        className={cn(
          'sticky top-0 z-10 flex flex-col items-center justify-center border-b border-gray-200 bg-white',
          day.isToday && 'bg-brand-50'
        )}
        style={{ height: DAY_HEADER_HEIGHT_PX }}
      >
        <span
          className={cn(
            'text-xs font-medium uppercase tracking-wide',
            day.isWorkDay ? 'text-gray-500' : COLORS.nonWorkDay.text
          )}
        >
          {day.dayNameShort}
        </span>
        <span
          className={cn(
            'mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold',
            day.isToday
              ? 'bg-brand-500 text-white'
              : day.isWorkDay
                ? 'text-gray-900'
                : COLORS.nonWorkDay.text
          )}
        >
          {format(day.date, 'd')}
        </span>
      </div>

      {/* All-day events banner */}
      {day.allDayEvents.length > 0 && (
        <div className="border-b border-gray-200 bg-gray-50 px-1 py-1">
          {day.allDayEvents.map((event) => (
            <div
              key={event.id}
              className={cn(
                'rounded px-2 py-0.5 text-xs font-medium truncate mb-0.5 last:mb-0',
                COLORS.busy.bg,
                COLORS.busy.text
              )}
              title={event.subject}
            >
              {event.subject}
            </div>
          ))}
        </div>
      )}

      {/* Time Grid */}
      <div className="relative" style={{ height: gridHeight }}>
        {/* Hour lines */}
        {hours.map((hour, index) => (
          <div
            key={hour}
            className={cn(
              'absolute left-0 right-0 border-t',
              index === 0 ? 'border-transparent' : COLORS.gridLine
            )}
            style={{ top: index * HOUR_HEIGHT_PX }}
          />
        ))}

        {/* Busy blocks */}
        {processedBusyBlocks.map((block) => (
          <BusyBlock key={block.id} block={block} />
        ))}

        {/* Candidate slots */}
        {day.candidateSlots.map((slot) => (
          <CandidateSlot
            key={slot.id}
            slot={slot}
          />
        ))}
      </div>
    </div>
  );
}
