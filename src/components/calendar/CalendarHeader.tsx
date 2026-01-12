'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { DURATION_OPTIONS } from '@/lib/calendar-view/constants';
import { formatWeekRange, getMaxWeekOffset } from '@/lib/calendar-view/utils';
import { CalendarLegend } from './CalendarLegend';

interface CalendarHeaderProps {
  weekStart: Date;
  weekEnd: Date;
  currentWeekOffset: number;
  daysAhead: number;
  selectedDuration: number;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onDurationChange: (duration: number) => void;
  isLoading?: boolean;
  className?: string;
}

export function CalendarHeader({
  weekStart,
  weekEnd,
  currentWeekOffset,
  daysAhead,
  selectedDuration,
  onPrevWeek,
  onNextWeek,
  onDurationChange,
  isLoading = false,
  className,
}: CalendarHeaderProps) {
  const maxWeekOffset = getMaxWeekOffset(daysAhead);
  const canGoPrev = currentWeekOffset > 0;
  const canGoNext = currentWeekOffset < maxWeekOffset;

  return (
    <div className={cn('space-y-3', className)}>
      {/* Top row: Navigation and duration */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Week navigation */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={onPrevWeek}
            disabled={!canGoPrev || isLoading}
            aria-label="Previous week"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <div className="min-w-[180px] text-center">
            <span className="text-sm font-semibold text-gray-900">
              {formatWeekRange(weekStart, weekEnd)}
            </span>
          </div>

          <Button
            variant="outline"
            size="icon"
            onClick={onNextWeek}
            disabled={!canGoNext || isLoading}
            aria-label="Next week"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Duration selector */}
        <div className="flex items-center gap-2">
          <label htmlFor="duration-select" className="text-sm text-gray-600">
            Meeting length:
          </label>
          <select
            id="duration-select"
            value={selectedDuration}
            onChange={(e) => onDurationChange(Number(e.target.value))}
            disabled={isLoading}
            className="h-9 rounded-md border border-gray-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            {DURATION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bottom row: Legend */}
      <CalendarLegend />
    </div>
  );
}
