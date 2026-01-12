'use client';

import { cn } from '@/lib/utils';
import { HOUR_HEIGHT_PX, DAY_HEADER_HEIGHT_PX } from '@/lib/calendar-view/constants';
import { getHoursArray } from '@/lib/calendar-view/utils';
import { TimeColumn } from './TimeColumn';
import { DayColumn } from './DayColumn';
import type { WeekData } from '@/lib/calendar-view/types';

interface WeekGridProps {
  weekData: WeekData;
  workStart: string;
  workEnd: string;
  className?: string;
}

export function WeekGrid({
  weekData,
  workStart,
  workEnd,
  className,
}: WeekGridProps) {
  const hours = getHoursArray(workStart, workEnd);
  const gridHeight = hours.length * HOUR_HEIGHT_PX + DAY_HEADER_HEIGHT_PX;

  return (
    <div
      className={cn(
        'flex overflow-auto rounded-lg border border-gray-200 bg-white',
        className
      )}
      style={{ maxHeight: `calc(100vh - 280px)`, minHeight: 400 }}
    >
      {/* Time column */}
      <div className="sticky left-0 z-20 bg-white">
        {/* Empty header space */}
        <div
          className="border-b border-gray-200 bg-white"
          style={{ height: DAY_HEADER_HEIGHT_PX }}
        />
        <TimeColumn workStart={workStart} workEnd={workEnd} />
      </div>

      {/* Day columns */}
      <div className="flex flex-1">
        {weekData.days.map((day) => (
          <DayColumn
            key={day.dateString}
            day={day}
            workStart={workStart}
            workEnd={workEnd}
          />
        ))}
      </div>
    </div>
  );
}
