'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Loader2, AlertCircle, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  getWeekBounds,
  parseTimeToHours,
  transformBusyBlocks,
  transformCandidateSlots,
  buildWeekData,
} from '@/lib/calendar-view/utils';
import type {
  WeekData,
  CandidateSlot,
  GenerateResponseWithBusy,
} from '@/lib/calendar-view/types';
import { useCalendarViewMode, useSelectedDay } from '@/lib/calendar-view/useCalendarView';
import { CalendarHeader } from './CalendarHeader';
import { WeekGrid } from './WeekGrid';
import { DayView } from './DayView';
import { AvailabilitySummary } from './AvailabilitySummary';

interface CalendarContainerProps {
  timezone: string;
  workStart: string;
  workEnd: string;
  workDays: number[];
  daysAhead: number;
  defaultDuration?: number;
  className?: string;
}

export function CalendarContainer({
  timezone,
  workStart,
  workEnd,
  workDays,
  daysAhead,
  defaultDuration = 60,
  className,
}: CalendarContainerProps) {
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0);
  const [selectedDuration, setSelectedDuration] = useState(defaultDuration);
  const [weekData, setWeekData] = useState<WeekData | null>(null);
  const [allSlots, setAllSlots] = useState<CandidateSlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Refs for request management (prevent race conditions)
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialLoadRef = useRef(true);

  // Sync selectedDuration when defaultDuration prop changes
  useEffect(() => {
    setSelectedDuration(defaultDuration);
  }, [defaultDuration]);

  // Responsive view mode (week vs day)
  const { viewMode, isMobile } = useCalendarViewMode();
  const { selectedDayIndex, setSelectedDayIndex } = useSelectedDay(7);

  // Get week bounds - MEMOIZED to prevent infinite re-renders
  const { weekStart, weekEnd } = useMemo(
    () => getWeekBounds(currentWeekOffset, timezone),
    [currentWeekOffset, timezone]
  );

  // Convert to ISO strings for stable dependency comparison
  const weekStartISO = weekStart.toISOString();
  const weekEndISO = weekEnd.toISOString();

  // Fetch calendar data
  const fetchCalendarData = useCallback(async () => {
    // Abort any in-flight request to prevent race conditions
    abortControllerRef.current?.abort();
    abortControllerRef.current = new AbortController();

    // Track request ID to ignore stale responses
    const currentRequestId = ++requestIdRef.current;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          duration: selectedDuration,
          daysInput: daysAhead,
          timezone,
          workDays,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error('Failed to fetch calendar data');
      }

      const data: GenerateResponseWithBusy = await response.json();

      // Ignore response if a newer request has been initiated
      if (currentRequestId !== requestIdRef.current) {
        return;
      }

      // Parse work hours
      const dayStartHour = Math.floor(parseTimeToHours(workStart));
      const dayEndHour = Math.ceil(parseTimeToHours(workEnd));

      // Transform data
      const busyBlocks = transformBusyBlocks(
        data.busyBlocks || [],
        dayStartHour,
        dayEndHour,
        timezone
      );

      const candidateSlots = transformCandidateSlots(
        data.slots || [],
        dayStartHour,
        dayEndHour,
        timezone
      );

      // Store all slots for availability summary
      setAllSlots(candidateSlots);

      // Build week data
      const newWeekData = buildWeekData(
        weekStart,
        weekEnd,
        busyBlocks,
        candidateSlots,
        workDays,
        timezone
      );

      setWeekData(newWeekData);
    } catch (err) {
      // Silently ignore aborted requests
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      // Ignore errors from stale requests
      if (currentRequestId !== requestIdRef.current) {
        return;
      }
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      // Only clear loading if this is still the current request
      if (currentRequestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [selectedDuration, daysAhead, timezone, workStart, workEnd, workDays, weekStartISO, weekEndISO, weekStart, weekEnd]);

  // Fetch on mount and when dependencies change (with debouncing)
  useEffect(() => {
    // Clear any pending debounce timeout
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    // Initial load: fetch immediately (no debounce delay)
    if (isInitialLoadRef.current) {
      isInitialLoadRef.current = false;
      fetchCalendarData();
      return;
    }

    // Subsequent updates: debounce 150ms to batch rapid changes
    debounceTimeoutRef.current = setTimeout(() => {
      fetchCalendarData();
    }, 150);

    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, [fetchCalendarData]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);

  // Navigation handlers
  const handlePrevWeek = useCallback(() => {
    setCurrentWeekOffset((prev) => Math.max(0, prev - 1));
  }, []);

  const handleNextWeek = useCallback(() => {
    setCurrentWeekOffset((prev) => prev + 1);
  }, []);

  // Loading state
  if (isLoading && !weekData) {
    return (
      <div className={cn('flex items-center justify-center py-20', className)}>
        <div className="flex flex-col items-center gap-3 text-gray-400">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="text-sm">Loading calendar...</span>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !weekData) {
    return (
      <div className={cn('py-10', className)}>
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium">Failed to load calendar</p>
            <p className="mt-1 text-sm">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  // Empty state (no week data)
  if (!weekData) {
    return (
      <div className={cn('py-20', className)}>
        <div className="flex flex-col items-center gap-3 text-gray-400">
          <Calendar className="h-10 w-10" />
          <p className="text-sm">No calendar data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Availability summary with copy functionality */}
      <AvailabilitySummary
        slots={allSlots}
        timezone={timezone}
        daysAhead={daysAhead}
        selectedDuration={selectedDuration}
      />

      {/* Header with navigation, duration, legend */}
      <CalendarHeader
        weekStart={weekStart}
        weekEnd={weekEnd}
        currentWeekOffset={currentWeekOffset}
        daysAhead={daysAhead}
        selectedDuration={selectedDuration}
        onPrevWeek={handlePrevWeek}
        onNextWeek={handleNextWeek}
        onDurationChange={setSelectedDuration}
        isLoading={isLoading}
      />

      {/* Calendar grid - responsive */}
      <div className="relative">
        {isLoading && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/60 backdrop-blur-sm rounded-lg">
            <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
          </div>
        )}

        {/* Week view (desktop) */}
        {viewMode === 'week' && (
          <WeekGrid
            weekData={weekData}
            workStart={workStart}
            workEnd={workEnd}
          />
        )}

        {/* Day view (mobile) */}
        {viewMode === 'day' && (
          <DayView
            days={weekData.days}
            selectedDayIndex={selectedDayIndex}
            workStart={workStart}
            workEnd={workEnd}
            onDayChange={setSelectedDayIndex}
          />
        )}
      </div>
    </div>
  );
}
