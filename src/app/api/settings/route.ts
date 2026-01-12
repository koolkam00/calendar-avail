import { auth } from '../../../auth';
import { prisma } from '../../../lib/prisma';
import {
  handleAPIError,
  validationError,
  unauthorizedError,
} from '../../../lib/api-error';
import { checkRateLimit, rateLimiters } from '../../../lib/rate-limit';
import { serializeWorkDays } from '../../../lib/preferences';

import { NextRequest, NextResponse } from 'next/server';

// Force Node.js runtime (Prisma doesn't support Edge Runtime)
export const runtime = 'nodejs';

// Helper to create rate limit response
function rateLimitResponse(result: { limit: number; remaining: number; reset: number }) {
  return NextResponse.json(
    { error: 'Too many requests. Please try again later.' },
    {
      status: 429,
      headers: {
        'X-RateLimit-Limit': result.limit.toString(),
        'X-RateLimit-Remaining': result.remaining.toString(),
        'Retry-After': Math.ceil((result.reset - Date.now()) / 1000).toString(),
      },
    }
  );
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return unauthorizedError();
    }

    // Rate limit by user ID (distributed via Redis)
    const rateLimitResult = await checkRateLimit(
      rateLimiters.settings,
      session.user.id
    );
    if (!rateLimitResult.success) {
      return rateLimitResponse(rateLimitResult);
    }

    const prefs = await prisma.userPreferences.findUnique({
      where: { userId: session.user.id },
    });

    return NextResponse.json(prefs || {});
  } catch (error: unknown) {
    return handleAPIError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return unauthorizedError();
    }

    // Rate limit by user ID (distributed via Redis)
    const rateLimitResult = await checkRateLimit(
      rateLimiters.settings,
      session.user.id
    );
    if (!rateLimitResult.success) {
      return rateLimitResponse(rateLimitResult);
    }

    // Check Content-Type header
    const contentType = req.headers.get('content-type');
    if (!contentType?.includes('application/json')) {
      return validationError('Content-Type must be application/json');
    }

    const body = await req.json();
    const {
      workStart,
      workEnd,
      workDays,
      timezone,
      defaultDuration,
      daysAhead,
      slotIncrement,
    } = body;

    // Validate workStart and workEnd format (HH:MM)
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (!timeRegex.test(workStart)) {
      return validationError(
        'Invalid workStart format. Expected HH:MM (e.g., 09:00)'
      );
    }
    if (!timeRegex.test(workEnd)) {
      return validationError(
        'Invalid workEnd format. Expected HH:MM (e.g., 17:00)'
      );
    }

    // Validate workStart is before workEnd
    const [startH, startM] = workStart.split(':').map(Number);
    const [endH, endM] = workEnd.split(':').map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    if (startMinutes >= endMinutes) {
      return validationError('workStart must be before workEnd');
    }

    // Validate workDays is an array of valid day numbers (0-6)
    if (!Array.isArray(workDays)) {
      return validationError('workDays must be an array');
    }
    if (workDays.length === 0) {
      return validationError('workDays must contain at least one day');
    }
    if (!workDays.every((d) => typeof d === 'number' && d >= 0 && d <= 6)) {
      return validationError(
        'workDays must contain numbers between 0 (Sunday) and 6 (Saturday)'
      );
    }

    // Validate timezone if provided
    if (timezone) {
      try {
        Intl.DateTimeFormat(undefined, { timeZone: timezone });
      } catch {
        return validationError(
          'Invalid timezone. Must be a valid IANA timezone (e.g., America/New_York)'
        );
      }
    }

    // Validate optional numeric fields
    if (
      defaultDuration !== undefined &&
      (typeof defaultDuration !== 'number' ||
        defaultDuration < 15 ||
        defaultDuration > 480)
    ) {
      return validationError(
        'defaultDuration must be a number between 15 and 480 minutes'
      );
    }

    if (
      daysAhead !== undefined &&
      (typeof daysAhead !== 'number' || daysAhead < 1 || daysAhead > 90)
    ) {
      return validationError('daysAhead must be a number between 1 and 90');
    }

    if (
      slotIncrement !== undefined &&
      (typeof slotIncrement !== 'number' ||
        slotIncrement < 5 ||
        slotIncrement > 120)
    ) {
      return validationError(
        'slotIncrement must be a number between 5 and 120 minutes'
      );
    }

    const updated = await prisma.userPreferences.upsert({
      where: { userId: session.user.id },
      create: {
        userId: session.user.id,
        workStart,
        workEnd,
        workDays: serializeWorkDays(workDays),
        timezone: timezone || 'America/New_York',
        ...(defaultDuration !== undefined && { defaultDuration }),
        ...(daysAhead !== undefined && { daysAhead }),
        ...(slotIncrement !== undefined && { slotIncrement }),
      },
      update: {
        workStart,
        workEnd,
        workDays: serializeWorkDays(workDays),
        ...(timezone && { timezone }),
        ...(defaultDuration !== undefined && { defaultDuration }),
        ...(daysAhead !== undefined && { daysAhead }),
        ...(slotIncrement !== undefined && { slotIncrement }),
      },
    });

    return NextResponse.json(updated);
  } catch (error: unknown) {
    return handleAPIError(error);
  }
}
