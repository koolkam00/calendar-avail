import { auth } from '../../../auth';
import { getCalendarEvents } from '../../../lib/graph';
import { computeAvailableSlots } from '../../../lib/availability';
import { prisma } from '../../../lib/prisma';
import { getValidAccessToken } from '../../../lib/token-refresh';
import {
  handleAPIError,
  validationError,
  unauthorizedError,
} from '../../../lib/api-error';
import { checkRateLimit, rateLimiters } from '../../../lib/rate-limit';
import { parseWorkDays } from '../../../lib/preferences';

import { NextRequest, NextResponse } from 'next/server';
import { addDays } from 'date-fns';

// Force Node.js runtime (Prisma doesn't support Edge Runtime)
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return unauthorizedError();
    }

    // Rate limit by user ID (distributed via Redis)
    const rateLimitResult = await checkRateLimit(
      rateLimiters.generate,
      session.user.id
    );
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': rateLimitResult.limit.toString(),
            'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
            'Retry-After': Math.ceil(
              (rateLimitResult.reset - Date.now()) / 1000
            ).toString(),
          },
        }
      );
    }

    // Check Content-Type header
    const contentType = req.headers.get('content-type');
    if (!contentType?.includes('application/json')) {
      return validationError('Content-Type must be application/json');
    }

    const body = await req.json();
    const {
      duration = 60,
      daysInput = 14,
      timezone = 'America/New_York',
      workDays: requestWorkDays,
    } = body;

    // Validate duration (15 minutes to 8 hours)
    if (typeof duration !== 'number' || duration < 15 || duration > 480) {
      return validationError(
        'Duration must be a number between 15 and 480 minutes'
      );
    }

    // Validate daysInput (1 to 90 days)
    if (typeof daysInput !== 'number' || daysInput < 1 || daysInput > 90) {
      return validationError('Days must be a number between 1 and 90');
    }

    // Validate timezone
    try {
      Intl.DateTimeFormat(undefined, { timeZone: timezone });
    } catch {
      return validationError(
        'Invalid timezone. Must be a valid IANA timezone (e.g., America/New_York)'
      );
    }

    // Validate workDays if provided (must be array of numbers 0-6)
    if (requestWorkDays !== undefined) {
      if (!Array.isArray(requestWorkDays) ||
          !requestWorkDays.every((d: unknown) => typeof d === 'number' && d >= 0 && d <= 6)) {
        return validationError(
          'workDays must be an array of numbers between 0 and 6'
        );
      }
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        accounts: true,
        preferences: true,
      },
    });

    // Microsoft Account
    const msAccount = user?.accounts.find(
      (a: { provider: string }) => a.provider === 'microsoft-entra-id'
    );
    if (!msAccount) {
      return validationError(
        'No Microsoft account connected. Please sign in with Microsoft.'
      );
    }

    // Get valid access token (auto-refreshes if expired)
    const accessToken = await getValidAccessToken(msAccount.id);

    const now = new Date();
    const end = addDays(now, daysInput);

    // Fetch calendar events
    const events = await getCalendarEvents(
      accessToken,
      now.toISOString(),
      end.toISOString()
    );

    // Transform events to busy blocks for calendar view
    const busyBlocks = events.map((event: {
      id?: string;
      subject?: string;
      start: { dateTime: string };
      end: { dateTime: string };
      isAllDay?: boolean;
    }, index: number) => ({
      id: event.id || `event-${index}`,
      subject: event.subject || 'Busy',
      start: event.start.dateTime + 'Z',
      end: event.end.dateTime + 'Z',
      isAllDay: event.isAllDay || false,
    }));

    // Load user preferences with safe defaults
    const prefs = user?.preferences || {
      workStart: '09:00',
      workEnd: '17:00',
      workDays: '[1,2,3,4,5]',
      slotIncrement: 30,
    };

    // Use request body workDays if provided, otherwise fall back to database preferences
    const workDaysArr = requestWorkDays ?? parseWorkDays(prefs.workDays);

    // Compute available slots
    const slots = computeAvailableSlots(now, end, events, {
      durationMinutes: duration,
      workStartHelper: prefs.workStart || '09:00',
      workEndHelper: prefs.workEnd || '17:00',
      workDays: workDaysArr,
      timezone: timezone,
      slotIncrement: prefs.slotIncrement || 30,
    });

    // Format results with calendar links
    const results = slots.map((slot) => {
      const subject = 'Meeting';
      const startStr = slot.start.toISOString();
      const endStr = slot.end.toISOString();
      const link = `https://outlook.office.com/calendar/0/deeplink/compose?subject=${encodeURIComponent(subject)}&startdt=${startStr}&enddt=${endStr}`;
      return { start: slot.start, end: slot.end, link };
    });

    return NextResponse.json({ slots: results, busyBlocks });
  } catch (error: unknown) {
    return handleAPIError(error);
  }
}
