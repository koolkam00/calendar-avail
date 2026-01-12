import { NextRequest, NextResponse } from 'next/server';
import { generateICS, validateICSOptions, ICSEventOptions } from '@/lib/ics';
import { checkRateLimit, rateLimiters } from '@/lib/rate-limit';
import { auth } from '@/auth';

export interface GenerateICSRequest {
  title?: string;
  description?: string;
  start: string; // ISO 8601 date string
  end: string;
  location?: string;
  organizer?: string;
  organizerName?: string;
  attendees?: string[];
  timezone?: string;
}

/**
 * POST /api/generate-ics
 * Generates an ICS file for a calendar event
 *
 * Headers returned:
 * - Content-Type: text/calendar; charset=utf-8
 * - Content-Disposition: attachment; filename="meeting.ics"
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // Authentication check
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Rate limiting - use authenticated user ID (distributed via Redis)
    const rateLimitResult = await checkRateLimit(
      rateLimiters.ics,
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

    const body: GenerateICSRequest = await request.json();

    // Validate the request
    const options: ICSEventOptions = {
      start: body.start,
      end: body.end,
      title: body.title,
      description: body.description,
      location: body.location,
      organizer: body.organizer,
      organizerName: body.organizerName,
      attendees: body.attendees,
      timezone: body.timezone,
    };

    try {
      validateICSOptions(options);
    } catch (validationError) {
      return NextResponse.json(
        {
          error:
            validationError instanceof Error
              ? validationError.message
              : 'Validation failed',
        },
        { status: 400 }
      );
    }

    // Generate the ICS content
    const icsContent = generateICS(options);

    // Generate a filename based on the event title
    // Remove CRLF characters first to prevent header injection attacks
    const safeTitle = (body.title || 'meeting')
      .replace(/[\r\n]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 50);

    // Return with proper headers for maximum compatibility
    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        // RFC 5545 specifies text/calendar as the MIME type
        'Content-Type': 'text/calendar; charset=utf-8',
        // Suggest a filename for download
        'Content-Disposition': `attachment; filename="${safeTitle}.ics"`,
        // Prevent caching of dynamic ICS content
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
        Expires: '0',
      },
    });
  } catch (error) {
    console.error('ICS generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate ICS file' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/generate-ics
 * Generates an ICS file from query parameters (for simple links)
 *
 * Query params:
 * - title: Event title
 * - start: ISO 8601 start time
 * - end: ISO 8601 end time
 * - description: Optional description
 * - location: Optional location
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // Authentication check
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Rate limiting - use authenticated user ID (distributed via Redis)
    const rateLimitResult = await checkRateLimit(
      rateLimiters.ics,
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

    const { searchParams } = new URL(request.url);

    const start = searchParams.get('start');
    const end = searchParams.get('end');

    if (!start || !end) {
      return NextResponse.json(
        { error: 'start and end query parameters are required' },
        { status: 400 }
      );
    }

    const options: ICSEventOptions = {
      start,
      end,
      title: searchParams.get('title') || undefined,
      description: searchParams.get('description') || undefined,
      location: searchParams.get('location') || undefined,
    };

    try {
      validateICSOptions(options);
    } catch (validationError) {
      return NextResponse.json(
        {
          error:
            validationError instanceof Error
              ? validationError.message
              : 'Validation failed',
        },
        { status: 400 }
      );
    }

    const icsContent = generateICS(options);

    // Remove CRLF characters first to prevent header injection attacks
    const safeTitle = (options.title || 'meeting')
      .replace(/[\r\n]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 50);

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="${safeTitle}.ics"`,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
        Expires: '0',
      },
    });
  } catch (error) {
    console.error('ICS generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate ICS file' },
      { status: 500 }
    );
  }
}
