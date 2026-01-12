/**
 * Microsoft Graph API client for calendar operations
 */

// Events with these statuses should block time (show as busy)
const BUSY_STATUSES = ['busy', 'oof', 'workingElsewhere', 'unknown'];

// Maximum pages to fetch (safety limit to prevent infinite loops)
const MAX_PAGES = 10;

// Retry configuration
const MAX_RETRIES = 3;
const INITIAL_BACKOFF_MS = 1000;

/**
 * Fetch with retry logic for transient failures
 */
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxRetries = MAX_RETRIES
): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);

      // Retry on 5xx errors (server errors) or 429 (rate limiting)
      if ((response.status >= 500 || response.status === 429) && attempt < maxRetries - 1) {
        const backoffMs = INITIAL_BACKOFF_MS * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
        continue;
      }

      return response;
    } catch (error) {
      lastError = error as Error;
      if (attempt < maxRetries - 1) {
        const backoffMs = INITIAL_BACKOFF_MS * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
      }
    }
  }

  throw lastError || new Error('Fetch failed after retries');
}

export interface CalendarEvent {
  id: string;
  subject: string;
  start: { dateTime: string };
  end: { dateTime: string };
  isAllDay: boolean;
  showAs: string;
}

/**
 * Get calendar events from Microsoft Graph API
 * Handles pagination automatically and filters out free/tentative events
 */
export async function getCalendarEvents(
  accessToken: string,
  startDateTime: string,
  endDateTime: string
): Promise<CalendarEvent[]> {
  const allEvents: CalendarEvent[] = [];

  const params = new URLSearchParams({
    startDateTime,
    endDateTime,
    $select: 'id,subject,start,end,isAllDay,showAs',
    $top: '100', // Request more events per page for efficiency
  });

  let url: string | null = `https://graph.microsoft.com/v1.0/me/calendarView?${params.toString()}`;
  let pageCount = 0;

  while (url && pageCount < MAX_PAGES) {
    pageCount++;

    const response = await fetchWithRetry(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        // Request times in UTC for consistent handling
        Prefer: 'outlook.timezone="UTC"',
      },
    });

    if (!response.ok) {
      // Handle authentication errors specifically
      if (response.status === 401) {
        throw new Error(
          'Microsoft authentication expired. Please sign in again.'
        );
      }

      // Try to get detailed error message from response
      let errorMessage = response.statusText;
      try {
        const error = await response.json();
        errorMessage = error.error?.message || errorMessage;
      } catch {
        // If parsing JSON fails, use statusText
      }

      throw new Error(`Graph API Error: ${errorMessage}`);
    }

    const data = await response.json();

    // Add events from this page
    if (data.value && Array.isArray(data.value)) {
      allEvents.push(...data.value);
    }

    // Check for next page
    url = data['@odata.nextLink'] || null;
  }

  // Filter out events that don't block time (free, tentative)
  // Keep events where showAs indicates the user is busy
  return allEvents.filter((event) => {
    const showAs = event.showAs?.toLowerCase() || 'busy';
    return BUSY_STATUSES.includes(showAs);
  });
}
