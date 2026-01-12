import { NextResponse } from 'next/server';

/**
 * Standard API error responses with appropriate user-facing messages
 * while logging full details server-side
 */

export class APIError extends Error {
  constructor(
    public statusCode: number,
    public userMessage: string,
    public internalMessage?: string
  ) {
    super(internalMessage || userMessage);
    this.name = 'APIError';
  }
}

/**
 * Handle API errors safely without leaking internal details
 */
export function handleAPIError(error: unknown): NextResponse {
  // Log full error details server-side
  console.error('API Error:', error);

  // Handle known error types
  if (error instanceof APIError) {
    return NextResponse.json(
      { error: error.userMessage },
      { status: error.statusCode }
    );
  }

  if (error instanceof SyntaxError) {
    return NextResponse.json(
      { error: 'Invalid request format' },
      { status: 400 }
    );
  }

  // Handle Graph API errors
  if (error instanceof Error) {
    if (error.message?.includes('authentication expired')) {
      return NextResponse.json(
        { error: 'Microsoft authentication expired. Please sign in again.' },
        { status: 401 }
      );
    }

    if (error.message?.includes('refresh token')) {
      return NextResponse.json(
        {
          error:
            'Session expired. Please sign out and sign in again to reconnect your Microsoft account.',
        },
        { status: 401 }
      );
    }

    if (error.message?.includes('Graph API Error')) {
      return NextResponse.json(
        {
          error:
            'Unable to fetch calendar data. Please try again or reconnect your Microsoft account.',
        },
        { status: 503 }
      );
    }
  }

  // Generic server error - don't expose details
  return NextResponse.json(
    { error: 'An unexpected error occurred. Please try again later.' },
    { status: 500 }
  );
}

/**
 * Validation error helper
 */
export function validationError(message: string): NextResponse {
  return NextResponse.json({ error: message }, { status: 400 });
}

/**
 * Unauthorized error helper
 */
export function unauthorizedError(
  message: string = 'Unauthorized'
): NextResponse {
  return NextResponse.json({ error: message }, { status: 401 });
}
