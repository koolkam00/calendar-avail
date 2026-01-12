'use client';

import { cn } from '@/lib/utils';
import { DAY_HEADER_HEIGHT_PX, HOUR_HEIGHT_PX, TIME_COLUMN_WIDTH_PX } from '@/lib/calendar-view/constants';

interface CalendarSkeletonProps {
  hours?: number;
  className?: string;
}

export function CalendarSkeleton({ hours = 8, className }: CalendarSkeletonProps) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const gridHeight = hours * HOUR_HEIGHT_PX;

  return (
    <div className={cn('space-y-4 animate-pulse', className)}>
      {/* Header skeleton */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="h-10 w-10 rounded-lg bg-gray-200" />
          <div className="h-5 w-40 rounded bg-gray-200" />
          <div className="h-10 w-10 rounded-lg bg-gray-200" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-4 w-24 rounded bg-gray-200" />
          <div className="h-9 w-24 rounded-md bg-gray-200" />
        </div>
      </div>

      {/* Legend skeleton */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-sm bg-gray-200" />
          <div className="h-3 w-10 rounded bg-gray-200" />
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-sm bg-gray-200" />
          <div className="h-3 w-14 rounded bg-gray-200" />
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-sm bg-gray-200" />
          <div className="h-3 w-20 rounded bg-gray-200" />
        </div>
      </div>

      {/* Grid skeleton */}
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <div className="flex">
          {/* Time column */}
          <div
            className="flex-shrink-0 border-r border-gray-200 bg-gray-50"
            style={{ width: TIME_COLUMN_WIDTH_PX }}
          >
            <div style={{ height: DAY_HEADER_HEIGHT_PX }} className="border-b border-gray-200" />
            {Array.from({ length: hours }).map((_, i) => (
              <div
                key={i}
                className="flex items-start justify-end pr-2 pt-1"
                style={{ height: HOUR_HEIGHT_PX }}
              >
                <div className="h-3 w-8 rounded bg-gray-200" />
              </div>
            ))}
          </div>

          {/* Day columns */}
          <div className="flex flex-1">
            {days.map((day, dayIndex) => (
              <div key={day} className="flex-1 border-r border-gray-100 last:border-r-0">
                {/* Day header */}
                <div
                  className="flex flex-col items-center justify-center border-b border-gray-200 bg-gray-50"
                  style={{ height: DAY_HEADER_HEIGHT_PX }}
                >
                  <div className="h-3 w-8 rounded bg-gray-200 mb-1" />
                  <div className="h-6 w-6 rounded-full bg-gray-200" />
                </div>

                {/* Time slots */}
                <div className="relative" style={{ height: gridHeight }}>
                  {/* Random placeholder blocks */}
                  {dayIndex % 2 === 0 && (
                    <div
                      className="absolute left-1 right-1 rounded bg-gray-100"
                      style={{ top: '10%', height: '15%' }}
                    />
                  )}
                  {dayIndex % 3 === 1 && (
                    <div
                      className="absolute left-1 right-1 rounded bg-gray-100"
                      style={{ top: '40%', height: '20%' }}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
