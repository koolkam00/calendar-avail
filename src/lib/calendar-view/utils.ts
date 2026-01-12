import {
  startOfWeek,
  endOfWeek,
  addWeeks,
  eachDayOfInterval,
  format,
  isToday,
  isSameDay,
  differenceInMinutes,
  addDays,
} from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { DAY_NAMES, DAY_NAMES_SHORT } from './constants';
import type {
  BusyBlock,
  CandidateSlot,
  DayColumnData,
  WeekData,
  GraphCalendarEvent,
} from './types';

/**
 * Get the Monday-Sunday bounds for a week offset from now
 */
export function getWeekBounds(
  weekOffset: number,
  timezone: string
): { weekStart: Date; weekEnd: Date } {
  const now = toZonedTime(new Date(), timezone);
  const targetDate = addWeeks(now, weekOffset);

  // Start of week (Monday)
  const weekStart = startOfWeek(targetDate, { weekStartsOn: 1 });
  // End of week (Sunday)
  const weekEnd = endOfWeek(targetDate, { weekStartsOn: 1 });

  return { weekStart, weekEnd };
}

/**
 * Check if a week offset is within the allowed range
 */
export function isWeekInRange(
  weekOffset: number,
  daysAhead: number,
  timezone: string
): boolean {
  const now = toZonedTime(new Date(), timezone);
  const { weekEnd } = getWeekBounds(weekOffset, timezone);
  const maxDate = addDays(now, daysAhead);

  // Week is valid if its start is before the max date
  return weekEnd <= maxDate || weekOffset === 0;
}

/**
 * Calculate the maximum week offset based on daysAhead
 */
export function getMaxWeekOffset(daysAhead: number): number {
  return Math.ceil(daysAhead / 7);
}

/**
 * Format week range for display (e.g., "Jan 6-12, 2026")
 */
export function formatWeekRange(weekStart: Date, weekEnd: Date): string {
  const startMonth = format(weekStart, 'MMM');
  const endMonth = format(weekEnd, 'MMM');
  const startDay = format(weekStart, 'd');
  const endDay = format(weekEnd, 'd');
  const year = format(weekEnd, 'yyyy');

  if (startMonth === endMonth) {
    return `${startMonth} ${startDay}-${endDay}, ${year}`;
  }
  return `${startMonth} ${startDay} - ${endMonth} ${endDay}, ${year}`;
}

/**
 * Calculate position and height for a time block (percentage-based)
 */
export function calculateBlockPosition(
  startTime: Date,
  endTime: Date,
  dayStartHour: number,
  dayEndHour: number
): { topPercent: number; heightPercent: number } {
  const totalMinutes = (dayEndHour - dayStartHour) * 60;

  const blockStartMinutes =
    startTime.getHours() * 60 + startTime.getMinutes() - dayStartHour * 60;
  const blockEndMinutes =
    endTime.getHours() * 60 + endTime.getMinutes() - dayStartHour * 60;

  const topPercent = Math.max(0, (blockStartMinutes / totalMinutes) * 100);
  const heightPercent = Math.max(
    0,
    ((blockEndMinutes - blockStartMinutes) / totalMinutes) * 100
  );

  return { topPercent, heightPercent };
}

/**
 * Parse time string (HH:MM) to hours
 */
export function parseTimeToHours(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours + minutes / 60;
}

/**
 * Get hours array for time column
 */
export function getHoursArray(workStart: string, workEnd: string): number[] {
  const startHour = Math.floor(parseTimeToHours(workStart));
  const endHour = Math.ceil(parseTimeToHours(workEnd));
  const hours: number[] = [];

  for (let h = startHour; h <= endHour; h++) {
    hours.push(h);
  }

  return hours;
}

/**
 * Format hour for display (e.g., "9 AM", "2 PM")
 */
export function formatHour(hour: number): string {
  if (hour === 0 || hour === 24) return '12 AM';
  if (hour === 12) return '12 PM';
  if (hour < 12) return `${hour} AM`;
  return `${hour - 12} PM`;
}

/**
 * Get timezone abbreviation
 */
export function getTimezoneAbbreviation(timezone: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      timeZoneName: 'short',
    });
    const parts = formatter.formatToParts(new Date());
    return parts.find((p) => p.type === 'timeZoneName')?.value || timezone;
  } catch {
    return timezone;
  }
}

/**
 * Format time for display (e.g., "10:00 AM")
 */
export function formatTime(date: Date): string {
  return format(date, 'h:mm a');
}

/**
 * Format time range for display
 */
export function formatTimeRange(startTime: Date, endTime: Date): string {
  return `${formatTime(startTime)} - ${formatTime(endTime)}`;
}

/**
 * Format date for display (e.g., "Wed, January 8, 2026")
 */
export function formatDateLong(date: Date): string {
  return format(date, 'EEE, MMMM d, yyyy');
}

/**
 * Generate copy text for a slot
 */
export function generateSlotCopyText(
  date: Date,
  startTime: Date,
  endTime: Date,
  timezone: string
): string {
  const dateStr = format(date, 'EEE, MMM d');
  const timeRange = formatTimeRange(startTime, endTime);
  const tzAbbrev = getTimezoneAbbreviation(timezone);

  return `${dateStr}: ${timeRange} (${tzAbbrev})`;
}

/**
 * Transform API busy blocks to UI BusyBlock type
 */
export function transformBusyBlocks(
  events: Array<{
    id: string;
    subject: string;
    start: string;
    end: string;
    isAllDay: boolean;
  }>,
  dayStartHour: number,
  dayEndHour: number,
  timezone: string
): BusyBlock[] {
  return events.map((event) => {
    const startTime = toZonedTime(new Date(event.start), timezone);
    const endTime = toZonedTime(new Date(event.end), timezone);

    const { topPercent, heightPercent } = event.isAllDay
      ? { topPercent: 0, heightPercent: 0 }
      : calculateBlockPosition(startTime, endTime, dayStartHour, dayEndHour);

    return {
      id: event.id,
      subject: event.subject || 'Busy',
      startTime,
      endTime,
      isAllDay: event.isAllDay,
      topPercent,
      heightPercent,
    };
  });
}

/**
 * Transform API slots to UI CandidateSlot type
 */
export function transformCandidateSlots(
  slots: Array<{ start: string; end: string; link: string }>,
  dayStartHour: number,
  dayEndHour: number,
  timezone: string
): CandidateSlot[] {
  return slots.map((slot, index) => {
    const startTime = toZonedTime(new Date(slot.start), timezone);
    const endTime = toZonedTime(new Date(slot.end), timezone);

    const { topPercent, heightPercent } = calculateBlockPosition(
      startTime,
      endTime,
      dayStartHour,
      dayEndHour
    );

    return {
      id: `slot-${index}-${slot.start}`,
      startTime,
      endTime,
      durationMinutes: differenceInMinutes(endTime, startTime),
      topPercent,
      heightPercent,
      outlookLink: slot.link,
    };
  });
}

/**
 * Group busy blocks and slots by day
 */
export function buildWeekData(
  weekStart: Date,
  weekEnd: Date,
  busyBlocks: BusyBlock[],
  candidateSlots: CandidateSlot[],
  workDays: number[],
  timezone: string
): WeekData {
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

  const dayColumns: DayColumnData[] = days.map((date) => {
    const dayOfWeek = date.getDay();
    const dateString = format(date, 'yyyy-MM-dd');

    // Filter busy blocks for this day
    const dayBusyBlocks = busyBlocks.filter((block) =>
      isSameDay(block.startTime, date)
    );

    // Separate all-day events
    const allDayEvents = dayBusyBlocks.filter((block) => block.isAllDay);
    const timedBusyBlocks = dayBusyBlocks.filter((block) => !block.isAllDay);

    // Filter candidate slots for this day
    const dayCandidateSlots = candidateSlots.filter((slot) =>
      isSameDay(slot.startTime, date)
    );

    return {
      date,
      dateString,
      dayOfWeek,
      dayName: DAY_NAMES[dayOfWeek],
      dayNameShort: DAY_NAMES_SHORT[dayOfWeek],
      isWorkDay: workDays.includes(dayOfWeek),
      isToday: isToday(date),
      busyBlocks: timedBusyBlocks,
      candidateSlots: dayCandidateSlots,
      allDayEvents,
    };
  });

  return {
    weekStart,
    weekEnd,
    days: dayColumns,
  };
}

/**
 * Handle overlapping busy blocks by assigning column indices
 */
export function assignOverlapColumns(blocks: BusyBlock[]): BusyBlock[] {
  if (blocks.length === 0) return [];

  // Sort by start time
  const sorted = [...blocks].sort(
    (a, b) => a.startTime.getTime() - b.startTime.getTime()
  );

  // Track active columns (end times)
  const columns: Date[] = [];

  return sorted.map((block) => {
    // Find first available column
    let columnIndex = columns.findIndex((endTime) => endTime <= block.startTime);

    if (columnIndex === -1) {
      // No available column, create new one
      columnIndex = columns.length;
      columns.push(block.endTime);
    } else {
      // Reuse column
      columns[columnIndex] = block.endTime;
    }

    return {
      ...block,
      columnIndex,
      totalColumns: Math.max(columns.length, 1),
    };
  });
}

/** Merged time range (consecutive slots combined) */
export interface MergedTimeRange {
  startTime: Date;
  endTime: Date;
}

/** Day with merged availability ranges */
export interface DayAvailability {
  date: Date;
  dateString: string;
  ranges: MergedTimeRange[];
}

/**
 * Merge consecutive time slots into ranges
 * E.g., 9-10, 10-11, 11-12 becomes 9-12
 */
export function mergeConsecutiveSlots(slots: CandidateSlot[]): MergedTimeRange[] {
  if (slots.length === 0) return [];

  // Sort by start time
  const sorted = [...slots].sort(
    (a, b) => a.startTime.getTime() - b.startTime.getTime()
  );

  const merged: MergedTimeRange[] = [];
  let currentRange: MergedTimeRange = {
    startTime: sorted[0].startTime,
    endTime: sorted[0].endTime,
  };

  for (let i = 1; i < sorted.length; i++) {
    const slot = sorted[i];

    // Check if this slot is consecutive (starts when current range ends)
    if (slot.startTime.getTime() === currentRange.endTime.getTime()) {
      // Extend the current range
      currentRange.endTime = slot.endTime;
    } else {
      // Save current range and start a new one
      merged.push(currentRange);
      currentRange = {
        startTime: slot.startTime,
        endTime: slot.endTime,
      };
    }
  }

  // Don't forget the last range
  merged.push(currentRange);

  return merged;
}

/**
 * Group slots by date and merge consecutive ones
 */
export function groupAndMergeSlotsByDate(
  slots: CandidateSlot[],
  timezone: string
): DayAvailability[] {
  if (slots.length === 0) return [];

  // Group slots by date
  const byDate = new Map<string, CandidateSlot[]>();

  for (const slot of slots) {
    const dateKey = format(slot.startTime, 'yyyy-MM-dd');
    if (!byDate.has(dateKey)) {
      byDate.set(dateKey, []);
    }
    byDate.get(dateKey)!.push(slot);
  }

  // Convert to array and sort by date
  const result: DayAvailability[] = [];

  const sortedDates = Array.from(byDate.keys()).sort();

  for (const dateKey of sortedDates) {
    const daySlots = byDate.get(dateKey)!;
    const mergedRanges = mergeConsecutiveSlots(daySlots);

    result.push({
      date: daySlots[0].startTime,
      dateString: dateKey,
      ranges: mergedRanges,
    });
  }

  return result;
}

/**
 * Format time for availability text (e.g., "9am", "2:30pm")
 */
function formatTimeShort(date: Date): string {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'pm' : 'am';
  const hour12 = hours % 12 || 12;

  if (minutes === 0) {
    return `${hour12}${ampm}`;
  }
  return `${hour12}:${minutes.toString().padStart(2, '0')}${ampm}`;
}

/**
 * Format all availability as copyable email text
 */
export function formatAvailabilityText(
  slots: CandidateSlot[],
  timezone: string,
  daysAhead: number,
  durationMinutes?: number
): string {
  const grouped = groupAndMergeSlotsByDate(slots, timezone);

  if (grouped.length === 0) {
    return 'No availability found for the selected period.';
  }

  const tzAbbrev = getTimezoneAbbreviation(timezone);
  const weeksText = daysAhead <= 7 ? 'this week' : `the next ${Math.ceil(daysAhead / 7)} weeks`;
  const durationText = durationMinutes
    ? durationMinutes >= 60
      ? `${durationMinutes / 60}-hour`
      : `${durationMinutes}-minute`
    : '';

  let text = durationText
    ? `My availability for ${durationText} meetings ${weeksText} (${tzAbbrev}):\n\n`
    : `My availability for ${weeksText} (${tzAbbrev}):\n\n`;

  for (const day of grouped) {
    const dayName = format(day.date, 'EEEE, MMM d');
    const ranges = day.ranges
      .map((r) => `${formatTimeShort(r.startTime)}-${formatTimeShort(r.endTime)}`)
      .join(', ');

    text += `${dayName}: ${ranges}\n`;
  }

  text += '\nLet me know what works best for you!';

  return text;
}
