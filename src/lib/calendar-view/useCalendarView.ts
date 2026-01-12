'use client';

import { useState, useEffect, useCallback } from 'react';
import { MOBILE_BREAKPOINT_PX } from './constants';
import type { CalendarViewMode } from './types';

/**
 * Hook to detect if we should use mobile view
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Check initial value
    const checkMobile = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT_PX);
    };

    // Initial check
    checkMobile();

    // Listen for resize
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return isMobile;
}

/**
 * Hook to manage calendar view mode (week vs day)
 */
export function useCalendarViewMode(): {
  viewMode: CalendarViewMode;
  setViewMode: (mode: CalendarViewMode) => void;
  isMobile: boolean;
} {
  const isMobile = useIsMobile();
  const [manualViewMode, setManualViewMode] = useState<CalendarViewMode | null>(null);

  // Auto-switch based on screen size, but allow manual override
  const viewMode: CalendarViewMode = manualViewMode ?? (isMobile ? 'day' : 'week');

  const setViewMode = useCallback((mode: CalendarViewMode) => {
    setManualViewMode(mode);
  }, []);

  // Reset manual override when screen size changes
  useEffect(() => {
    setManualViewMode(null);
  }, [isMobile]);

  return { viewMode, setViewMode, isMobile };
}

/**
 * Hook to manage selected day index for mobile view
 */
export function useSelectedDay(daysCount: number = 7): {
  selectedDayIndex: number;
  setSelectedDayIndex: (index: number) => void;
  goToPrevDay: () => void;
  goToNextDay: () => void;
  canGoPrev: boolean;
  canGoNext: boolean;
} {
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);

  const canGoPrev = selectedDayIndex > 0;
  const canGoNext = selectedDayIndex < daysCount - 1;

  const goToPrevDay = useCallback(() => {
    setSelectedDayIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const goToNextDay = useCallback(() => {
    setSelectedDayIndex((prev) => Math.min(daysCount - 1, prev + 1));
  }, [daysCount]);

  return {
    selectedDayIndex,
    setSelectedDayIndex,
    goToPrevDay,
    goToNextDay,
    canGoPrev,
    canGoNext,
  };
}
