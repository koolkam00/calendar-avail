/**
 * Working hours configuration for a specific day of the week.
 */
export interface WorkingHours {
  /** Day of week: 0 = Sunday, 1 = Monday, ..., 6 = Saturday */
  dayOfWeek: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Start time in 24-hour format, e.g., "09:00" (local time) */
  startTime: string;
  /** End time in 24-hour format, e.g., "17:00" (local time) */
  endTime: string;
  /** Whether this day is enabled for meetings */
  enabled: boolean;
}

/**
 * A busy time block from the user's calendar.
 */
export interface BusyBlock {
  /** Start of the busy period (UTC) */
  start: Date;
  /** End of the busy period (UTC) */
  end: Date;
}

/**
 * A single available time slot.
 */
export interface TimeSlot {
  /** Start of the slot (UTC) */
  start: Date;
  /** End of the slot (UTC) */
  end: Date;
}

/**
 * Available slots grouped by date.
 */
export interface SlotsByDate {
  /** Date string in YYYY-MM-DD format (user's timezone) */
  date: string;
  /** Available slots for this date */
  slots: TimeSlot[];
}

/**
 * Input parameters for the slot-finding algorithm.
 */
export interface FindSlotsInput {
  /** Working hours configuration for each day of the week */
  workingHours: WorkingHours[];
  /** Duration of each meeting slot in minutes */
  meetingDurationMinutes: number;
  /** Date range to search for slots */
  dateRange: {
    /** Start date (inclusive) */
    start: Date;
    /** End date (inclusive) */
    end: Date;
  };
  /** Existing busy blocks from the calendar */
  busyBlocks: BusyBlock[];
  /** IANA timezone, e.g., "America/New_York" */
  timezone: string;
  /** Maximum number of days with slots to return (optional) */
  maxDays?: number;
}

/**
 * Output of the slot-finding algorithm.
 */
export interface FindSlotsOutput {
  /** Slots grouped by date, ordered chronologically */
  slotsByDate: SlotsByDate[];
}
