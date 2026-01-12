// Calendar View Types

/** Raw calendar event from Microsoft Graph API */
export interface GraphCalendarEvent {
  id: string;
  subject: string;
  start: {
    dateTime: string;
    timeZone?: string;
  };
  end: {
    dateTime: string;
    timeZone?: string;
  };
  isAllDay?: boolean;
  showAs?: 'free' | 'tentative' | 'busy' | 'oof' | 'workingElsewhere' | 'unknown';
}

/** Normalized busy block for UI rendering */
export interface BusyBlock {
  id: string;
  subject: string;
  startTime: Date;
  endTime: Date;
  isAllDay: boolean;
  /** Position from top of day grid (percentage) */
  topPercent: number;
  /** Height in day grid (percentage) */
  heightPercent: number;
  /** Column index for overlapping events (0-based) */
  columnIndex?: number;
  /** Total columns when overlapping */
  totalColumns?: number;
}

/** Candidate meeting slot that user can select */
export interface CandidateSlot {
  id: string;
  startTime: Date;
  endTime: Date;
  durationMinutes: number;
  /** Position from top of day grid (percentage) */
  topPercent: number;
  /** Height in day grid (percentage) */
  heightPercent: number;
  /** Outlook calendar deep link */
  outlookLink: string;
}

/** Represents a single day column in the week grid */
export interface DayColumnData {
  date: Date;
  /** YYYY-MM-DD format */
  dateString: string;
  /** Day of week (0-6, Sun-Sat) */
  dayOfWeek: number;
  /** Full day name (Monday, etc.) */
  dayName: string;
  /** Short day name (Mon, etc.) */
  dayNameShort: string;
  /** Whether this is a configured work day */
  isWorkDay: boolean;
  /** Whether this is today */
  isToday: boolean;
  /** Busy blocks for this day */
  busyBlocks: BusyBlock[];
  /** Candidate slots for this day */
  candidateSlots: CandidateSlot[];
  /** All-day events for this day */
  allDayEvents: BusyBlock[];
}

/** Week data structure for the calendar view */
export interface WeekData {
  /** Monday of the week */
  weekStart: Date;
  /** Sunday of the week */
  weekEnd: Date;
  /** Array of 7 days (Mon-Sun) */
  days: DayColumnData[];
}

/** Configuration for the calendar view */
export interface CalendarViewConfig {
  timezone: string;
  workStart: string;
  workEnd: string;
  workDays: number[];
  selectedDuration: number;
  daysAhead: number;
  /** 0 = current week, 1 = next week, etc. */
  currentWeekOffset: number;
}

/** Selected slot for detail panel */
export interface SelectedSlotDetails {
  slot: CandidateSlot;
  date: Date;
  formattedDate: string;
  formattedTimeRange: string;
  timezoneAbbrev: string;
  durationMinutes: number;
  copyText: string;
  outlookLink: string;
}

/** View mode for responsive design */
export type CalendarViewMode = 'week' | 'day';

/** Dashboard view tab */
export type DashboardView = 'text' | 'calendar';

/** API response from /api/generate with busy blocks */
export interface GenerateResponseWithBusy {
  slots: Array<{
    start: string;
    end: string;
    link: string;
  }>;
  busyBlocks: Array<{
    id: string;
    subject: string;
    start: string;
    end: string;
    isAllDay: boolean;
  }>;
}
