// Calendar View Constants

/** Hours to display in the time column */
export const DEFAULT_WORK_START = '09:00';
export const DEFAULT_WORK_END = '17:00';

/** Day names */
export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const DAY_NAMES_SHORT = [
  'Sun',
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
] as const;

/** Height of each hour row in pixels */
export const HOUR_HEIGHT_PX = 60;

/** Height of the day header in pixels */
export const DAY_HEADER_HEIGHT_PX = 60;

/** Width of the time column in pixels */
export const TIME_COLUMN_WIDTH_PX = 60;

/** Minimum slot height in pixels for visibility */
export const MIN_SLOT_HEIGHT_PX = 20;

/** Grid colors using existing Tailwind design tokens */
export const COLORS = {
  busy: {
    bg: 'bg-gray-100',
    border: 'border-gray-300',
    text: 'text-gray-700',
  },
  candidate: {
    bg: 'bg-brand-50',
    border: 'border-brand-200',
    text: 'text-brand-700',
    bgHover: 'hover:bg-brand-100',
    borderHover: 'hover:border-brand-400',
  },
  candidateSelected: {
    bg: 'bg-brand-500',
    border: 'border-brand-600',
    text: 'text-white',
  },
  nonWorkDay: {
    bg: 'bg-gray-50',
    text: 'text-gray-400',
  },
  today: {
    ring: 'ring-2 ring-brand-500',
  },
  gridLine: 'border-gray-100',
  gridLineHour: 'border-gray-200',
} as const;

/** Duration options in minutes */
export const DURATION_OPTIONS = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 45, label: '45 min' },
  { value: 60, label: '60 min' },
  { value: 90, label: '90 min' },
] as const;

/** Mobile breakpoint in pixels */
export const MOBILE_BREAKPOINT_PX = 768;

/** Animation duration in ms */
export const ANIMATION_DURATION_MS = 200;
