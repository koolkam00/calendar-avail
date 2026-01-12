import {
  addMinutes,
  areIntervalsOverlapping,
  eachDayOfInterval,
  isBefore,
  isAfter,
  set,
} from 'date-fns';
import { toZonedTime, fromZonedTime } from 'date-fns-tz';

export interface TimeSlot {
  start: Date;
  end: Date;
}

export interface CalendarEvent {
  start: {
    dateTime: string;
  };
  end: {
    dateTime: string;
  };
}

export interface AvailabilityConfig {
  durationMinutes: number;
  workStartHelper: string;
  workEndHelper: string;
  workDays: number[];
  timezone: string;
  slotIncrement?: number;
}

export function computeAvailableSlots(
  rangeStart: Date,
  rangeEnd: Date,
  events: CalendarEvent[],
  config: AvailabilityConfig
): TimeSlot[] {
  const {
    durationMinutes,
    workStartHelper,
    workEndHelper,
    workDays,
    timezone,
    slotIncrement = 30,
  } = config;
  const slots: TimeSlot[] = [];

  const startInTz = toZonedTime(rangeStart, timezone);
  const endInTz = toZonedTime(rangeEnd, timezone);

  const days = eachDayOfInterval({ start: startInTz, end: endInTz });

  for (const day of days) {
    const dayOfWeek = day.getDay();
    if (!workDays.includes(dayOfWeek)) continue;

    const [startH, startM] = workStartHelper.split(':').map(Number);
    const [endH, endM] = workEndHelper.split(':').map(Number);

    const workStartLocal = set(day, {
      hours: startH,
      minutes: startM,
      seconds: 0,
      milliseconds: 0,
    });
    const workEndLocal = set(day, {
      hours: endH,
      minutes: endM,
      seconds: 0,
      milliseconds: 0,
    });

    const workStartUtc = fromZonedTime(workStartLocal, timezone);
    const workEndUtc = fromZonedTime(workEndLocal, timezone);

    if (isBefore(workEndUtc, workStartUtc)) continue;

    const dayEvents = events
      .filter((e) => {
        const eStart = new Date(e.start.dateTime + 'Z');
        const eEnd = new Date(e.end.dateTime + 'Z');

        return areIntervalsOverlapping(
          { start: workStartUtc, end: workEndUtc },
          { start: eStart, end: eEnd }
        );
      })
      .map((e) => ({
        start: new Date(e.start.dateTime + 'Z'),
        end: new Date(e.end.dateTime + 'Z'),
      }));

    dayEvents.sort((a, b) => a.start.getTime() - b.start.getTime());

    let currentCursor = workStartUtc;

    while (isBefore(currentCursor, workEndUtc)) {
      const potentialEnd = addMinutes(currentCursor, durationMinutes);

      if (isAfter(potentialEnd, workEndUtc)) break;

      const isBusy = dayEvents.some((e) =>
        areIntervalsOverlapping(
          { start: currentCursor, end: potentialEnd },
          { start: e.start, end: e.end }
        )
      );

      if (!isBusy) {
        slots.push({ start: currentCursor, end: potentialEnd });
        currentCursor = potentialEnd;
      } else {
        currentCursor = addMinutes(currentCursor, slotIncrement);
      }
    }
  }

  return slots;
}
