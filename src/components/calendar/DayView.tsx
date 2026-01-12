'use client';

import { format } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { COLORS, HOUR_HEIGHT_PX } from '@/lib/calendar-view/constants';
import { getHoursArray, formatHour, assignOverlapColumns } from '@/lib/calendar-view/utils';
import { BusyBlock } from './BusyBlock';
import { CandidateSlot } from './CandidateSlot';
import type { DayColumnData } from '@/lib/calendar-view/types';

interface DayViewProps {
  days: DayColumnData[];
  selectedDayIndex: number;
  workStart: string;
  workEnd: string;
  onDayChange: (index: number) => void;
  className?: string;
}

export function DayView({
  days,
  selectedDayIndex,
  workStart,
  workEnd,
  onDayChange,
  className,
}: DayViewProps) {
  const hours = getHoursArray(workStart, workEnd);
  const gridHeight = hours.length * HOUR_HEIGHT_PX;

  const currentDay = days[selectedDayIndex];
  const canGoPrev = selectedDayIndex > 0;
  const canGoNext = selectedDayIndex < days.length - 1;

  if (!currentDay) return null;

  // Process overlapping busy blocks
  const processedBusyBlocks = assignOverlapColumns(currentDay.busyBlocks);

  return (
    <div className={cn('space-y-3', className)}>
      {/* Day navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDayChange(selectedDayIndex - 1)}
          disabled={!canGoPrev}
          className="gap-1"
        >
          <ChevronLeft className="h-4 w-4" />
          Prev
        </Button>

        <div className="text-center">
          <div
            className={cn(
              'text-sm font-medium',
              currentDay.isWorkDay ? 'text-gray-900' : COLORS.nonWorkDay.text
            )}
          >
            {currentDay.dayName}
          </div>
          <div
            className={cn(
              'text-lg font-semibold',
              currentDay.isToday ? 'text-brand-600' : 'text-gray-900'
            )}
          >
            {format(currentDay.date, 'MMM d')}
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDayChange(selectedDayIndex + 1)}
          disabled={!canGoNext}
          className="gap-1"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Day dots indicator */}
      <div className="flex justify-center gap-1.5">
        {days.map((day, index) => (
          <button
            key={day.dateString}
            type="button"
            onClick={() => onDayChange(index)}
            className={cn(
              'h-2 w-2 rounded-full transition-all',
              index === selectedDayIndex
                ? 'bg-brand-500 w-4'
                : day.isToday
                  ? 'bg-brand-300'
                  : 'bg-gray-300'
            )}
            aria-label={`Go to ${day.dayName}`}
          />
        ))}
      </div>

      {/* All-day events */}
      {currentDay.allDayEvents.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-2">
          <p className="mb-1.5 text-xs font-medium text-gray-500 uppercase">All day</p>
          {currentDay.allDayEvents.map((event) => (
            <div
              key={event.id}
              className={cn(
                'rounded px-2 py-1 text-sm font-medium mb-1 last:mb-0',
                COLORS.busy.bg,
                COLORS.busy.text
              )}
            >
              {event.subject}
            </div>
          ))}
        </div>
      )}

      {/* Time grid */}
      <div
        className={cn(
          'relative rounded-lg border border-gray-200 overflow-auto',
          !currentDay.isWorkDay && COLORS.nonWorkDay.bg
        )}
        style={{ maxHeight: 'calc(100vh - 400px)', minHeight: 300 }}
      >
        <div className="flex" style={{ minHeight: gridHeight }}>
          {/* Time labels */}
          <div className="flex-shrink-0 w-14 border-r border-gray-200 bg-white">
            {hours.map((hour, index) => (
              <div
                key={hour}
                className="relative flex items-start justify-end pr-2 pt-0 text-xs text-gray-500"
                style={{ height: HOUR_HEIGHT_PX }}
              >
                {index > 0 && (
                  <span className="-mt-2 select-none">{formatHour(hour)}</span>
                )}
              </div>
            ))}
          </div>

          {/* Events area */}
          <div className="relative flex-1">
            {/* Hour lines */}
            {hours.map((hour, index) => (
              <div
                key={hour}
                className={cn(
                  'absolute left-0 right-0 border-t',
                  index === 0 ? 'border-transparent' : 'border-gray-100'
                )}
                style={{ top: index * HOUR_HEIGHT_PX }}
              />
            ))}

            {/* Busy blocks */}
            {processedBusyBlocks.map((block) => (
              <BusyBlock key={block.id} block={block} />
            ))}

            {/* Candidate slots */}
            {currentDay.candidateSlots.map((slot) => (
              <CandidateSlot
                key={slot.id}
                slot={slot}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
