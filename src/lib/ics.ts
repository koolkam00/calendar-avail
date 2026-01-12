/**
 * ICS (iCalendar) Generation Utility
 * Generates RFC 5545 compliant iCalendar files for meeting requests
 * https://datatracker.ietf.org/doc/html/rfc5545
 */

export interface ICSEventOptions {
  /** Event start time (ISO 8601 string or Date) */
  start: string | Date;
  /** Event end time (ISO 8601 string or Date) */
  end: string | Date;
  /** IANA timezone (e.g., 'America/New_York') */
  timezone?: string;
  /** Event title/summary */
  title?: string;
  /** Event description */
  description?: string;
  /** Organizer email */
  organizer?: string;
  /** Organizer display name */
  organizerName?: string;
  /** Attendee email(s) */
  attendees?: string[];
  /** Event location */
  location?: string;
  /** Unique identifier - auto-generated deterministically if not provided */
  uid?: string;
}

/**
 * Email validation regex (RFC 5322 inspired)
 * More comprehensive than simple checks:
 * - Local part: alphanumeric, dots, hyphens, underscores, plus signs
 * - Domain: alphanumeric with hyphens, proper TLD structure
 * - Maximum length checks for security
 */
const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

/**
 * Validate an email address format
 * Checks for RFC 5322 compliance and reasonable length limits
 */
export function isValidEmail(email: string): boolean {
  // Check length limits (RFC 5321: local-part max 64, domain max 255)
  if (!email || email.length > 254) {
    return false;
  }

  const parts = email.split('@');
  if (parts.length !== 2) {
    return false;
  }

  const [localPart, domain] = parts;
  if (localPart.length > 64 || domain.length > 255) {
    return false;
  }

  // Reject consecutive dots or dots at start/end
  if (
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..')
  ) {
    return false;
  }

  return EMAIL_REGEX.test(email);
}

/**
 * Escape special characters per RFC 5545
 * Backslash, semicolon, and comma must be escaped
 * Newlines become \n
 */
export function escapeICSText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Format date to iCalendar format
 * Uses UTC (YYYYMMDDTHHMMSSZ) for maximum compatibility
 */
export function formatICSDate(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');

  return (
    date.getUTCFullYear().toString() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  );
}

/**
 * Simple hash function for generating deterministic UIDs
 * Uses djb2 algorithm - fast and produces good distribution
 */
function simpleHash(str: string): string {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) ^ str.charCodeAt(i);
  }
  // Convert to unsigned 32-bit and then to hex
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Generate a deterministic unique identifier for the event
 * Same event properties will always produce the same UID
 * This allows for idempotent calendar updates
 */
export function generateDeterministicUID(
  options: ICSEventOptions,
  domain: string = 'calendar-avail'
): string {
  const startDate =
    options.start instanceof Date ? options.start : new Date(options.start);
  const endDate =
    options.end instanceof Date ? options.end : new Date(options.end);

  // Create a stable string from event properties
  const hashInput = [
    options.title || 'Meeting',
    startDate.toISOString(),
    endDate.toISOString(),
    options.location || '',
    options.organizer || '',
  ].join('|');

  // Generate two hashes for more uniqueness (64 bits total)
  const hash1 = simpleHash(hashInput);
  const hash2 = simpleHash(hashInput + '|salt');

  return `${hash1}${hash2}@${domain}`;
}

/**
 * Generate a random UID (legacy, for backwards compatibility)
 */
export function generateUID(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 10);
  return `${timestamp}-${random}@calendar-avail`;
}

/**
 * Fold long lines per RFC 5545 (max 75 octets per line)
 * Lines are folded by inserting a CRLF followed by a space
 */
export function foldLine(line: string): string {
  const MAX_LINE_LENGTH = 75;
  if (line.length <= MAX_LINE_LENGTH) {
    return line;
  }

  const result: string[] = [];
  let remaining = line;

  // First line can be full length
  result.push(remaining.substring(0, MAX_LINE_LENGTH));
  remaining = remaining.substring(MAX_LINE_LENGTH);

  // Continuation lines have one less char (for the leading space)
  while (remaining.length > 0) {
    result.push(' ' + remaining.substring(0, MAX_LINE_LENGTH - 1));
    remaining = remaining.substring(MAX_LINE_LENGTH - 1);
  }

  return result.join('\r\n');
}

/**
 * Generate an iCalendar (ICS) file content for a meeting request
 *
 * @param options - Event configuration options
 * @returns ICS file content as a string
 *
 * @example
 * ```ts
 * const ics = generateICS({
 *   start: '2024-01-15T10:00:00',
 *   end: '2024-01-15T11:00:00',
 *   timezone: 'America/New_York',
 *   title: 'Team Sync',
 *   description: 'Weekly team standup',
 * });
 * ```
 */
export function generateICS(options: ICSEventOptions): string {
  const startDate =
    options.start instanceof Date ? options.start : new Date(options.start);
  const endDate =
    options.end instanceof Date ? options.end : new Date(options.end);

  const now = new Date();
  // Use deterministic UID by default for idempotent updates
  const uid = options.uid || generateDeterministicUID(options);
  const title = options.title || 'Meeting';

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Availability Emailer//EN',
    'CALSCALE:GREGORIAN',
    // METHOD:PUBLISH is more universally compatible than REQUEST
    // REQUEST requires ORGANIZER and may not work in all clients
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatICSDate(now)}`,
    `DTSTART:${formatICSDate(startDate)}`,
    `DTEND:${formatICSDate(endDate)}`,
    foldLine(`SUMMARY:${escapeICSText(title)}`),
  ];

  // Add optional fields
  if (options.description) {
    lines.push(foldLine(`DESCRIPTION:${escapeICSText(options.description)}`));
  }

  if (options.location) {
    lines.push(foldLine(`LOCATION:${escapeICSText(options.location)}`));
  }

  // Organizer is important for meeting requests
  if (options.organizer) {
    const orgName = options.organizerName
      ? `CN=${escapeICSText(options.organizerName)}`
      : '';
    const orgLine = orgName
      ? `ORGANIZER;${orgName}:mailto:${options.organizer}`
      : `ORGANIZER:mailto:${options.organizer}`;
    lines.push(foldLine(orgLine));
  }

  // Add attendees if provided
  if (options.attendees && options.attendees.length > 0) {
    for (const attendee of options.attendees) {
      lines.push(foldLine(`ATTENDEE;RSVP=TRUE:mailto:${attendee}`));
    }
  }

  // SEQUENCE:0 indicates this is the original event (not an update)
  lines.push('SEQUENCE:0');
  // STATUS:CONFIRMED for meeting requests
  lines.push('STATUS:CONFIRMED');
  // TRANSP:OPAQUE means this event blocks time (shows as busy)
  lines.push('TRANSP:OPAQUE');

  lines.push('END:VEVENT');
  lines.push('END:VCALENDAR');

  // ICS files use CRLF line endings per RFC 5545
  return lines.join('\r\n') + '\r\n';
}

/**
 * Validate ICS options before generation
 * @throws Error if required fields are missing or invalid
 */
export function validateICSOptions(options: Partial<ICSEventOptions>): void {
  if (!options.start) {
    throw new Error('Start time is required');
  }
  if (!options.end) {
    throw new Error('End time is required');
  }

  const startDate = new Date(options.start);
  const endDate = new Date(options.end);

  if (isNaN(startDate.getTime())) {
    throw new Error('Invalid start time format');
  }
  if (isNaN(endDate.getTime())) {
    throw new Error('Invalid end time format');
  }
  if (endDate <= startDate) {
    throw new Error('End time must be after start time');
  }

  // Validate organizer email if provided
  if (options.organizer && !isValidEmail(options.organizer)) {
    throw new Error(`Invalid organizer email format: ${options.organizer}`);
  }

  // Validate attendee emails if provided
  if (options.attendees && options.attendees.length > 0) {
    for (const attendee of options.attendees) {
      if (!isValidEmail(attendee)) {
        throw new Error(`Invalid attendee email format: ${attendee}`);
      }
    }
  }
}

/**
 * Validation result for ICS content
 */
export interface ICSValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validate ICS content structure per RFC 5545
 * Performs structural validation without parsing the full grammar
 */
export function validateICSContent(content: string): ICSValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check for required VCALENDAR wrapper
  if (!content.includes('BEGIN:VCALENDAR')) {
    errors.push('Missing BEGIN:VCALENDAR');
  }
  if (!content.includes('END:VCALENDAR')) {
    errors.push('Missing END:VCALENDAR');
  }

  // Check BEGIN comes before END
  const beginIdx = content.indexOf('BEGIN:VCALENDAR');
  const endIdx = content.indexOf('END:VCALENDAR');
  if (beginIdx !== -1 && endIdx !== -1 && beginIdx > endIdx) {
    errors.push('END:VCALENDAR appears before BEGIN:VCALENDAR');
  }

  // Check for required VERSION
  if (!content.includes('VERSION:2.0')) {
    errors.push('Missing or invalid VERSION (must be 2.0)');
  }

  // Check for required PRODID
  if (!content.includes('PRODID:')) {
    errors.push('Missing PRODID');
  }

  // Check VEVENT structure
  const veventBeginCount = (content.match(/BEGIN:VEVENT/g) || []).length;
  const veventEndCount = (content.match(/END:VEVENT/g) || []).length;

  if (veventBeginCount !== veventEndCount) {
    errors.push(
      `Mismatched VEVENT count: ${veventBeginCount} BEGIN vs ${veventEndCount} END`
    );
  }

  // Check for required VEVENT properties
  if (veventBeginCount > 0) {
    if (!content.includes('UID:')) {
      errors.push('VEVENT missing required UID property');
    }
    if (!content.includes('DTSTAMP:')) {
      errors.push('VEVENT missing required DTSTAMP property');
    }
    if (!content.includes('DTSTART:')) {
      errors.push('VEVENT missing required DTSTART property');
    }
  }

  // Check line endings (should be CRLF per RFC 5545)
  const hasCRLF = content.includes('\r\n');
  const hasLF = content.includes('\n') && !content.includes('\r\n');

  if (!hasCRLF && hasLF) {
    warnings.push(
      'Line endings should be CRLF (\\r\\n) per RFC 5545, found LF only'
    );
  }

  // Check for line length violations
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Skip continuation lines (start with space/tab)
    if (line.startsWith(' ') || line.startsWith('\t')) {
      continue;
    }
    // Check byte length (UTF-8 can have multi-byte chars)
    const byteLength = new TextEncoder().encode(line).length;
    if (byteLength > 75) {
      warnings.push(`Line ${i + 1} exceeds 75 octets (${byteLength} bytes)`);
    }
  }

  // Validate date formats (basic check)
  const dtRegex = /DT(?:START|END|STAMP):(\d{8}T\d{6}Z?)/g;
  let match;
  while ((match = dtRegex.exec(content)) !== null) {
    const dateStr = match[1];
    // Check format validity
    const month = parseInt(dateStr.substring(4, 6));
    const day = parseInt(dateStr.substring(6, 8));
    const hour = parseInt(dateStr.substring(9, 11));
    const minute = parseInt(dateStr.substring(11, 13));
    const second = parseInt(dateStr.substring(13, 15));

    if (month < 1 || month > 12) {
      errors.push(`Invalid month in date: ${dateStr}`);
    }
    if (day < 1 || day > 31) {
      errors.push(`Invalid day in date: ${dateStr}`);
    }
    if (hour > 23 || minute > 59 || second > 59) {
      errors.push(`Invalid time in date: ${dateStr}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Generate calendar links for various providers
 */
export function generateGoogleCalendarUrl(options: ICSEventOptions): string {
  const startDate =
    options.start instanceof Date ? options.start : new Date(options.start);
  const endDate =
    options.end instanceof Date ? options.end : new Date(options.end);

  const formatGoogleDate = (d: Date) => formatICSDate(d).replace('Z', '');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: options.title || 'Meeting',
    dates: `${formatGoogleDate(startDate)}Z/${formatGoogleDate(endDate)}Z`,
  });

  if (options.description) {
    params.set('details', options.description);
  }
  if (options.location) {
    params.set('location', options.location);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function generateOutlookCalendarUrl(options: ICSEventOptions): string {
  const startDate =
    options.start instanceof Date ? options.start : new Date(options.start);
  const endDate =
    options.end instanceof Date ? options.end : new Date(options.end);

  const params = new URLSearchParams({
    rru: 'addevent',
    subject: options.title || 'Meeting',
    startdt: startDate.toISOString(),
    enddt: endDate.toISOString(),
    allday: 'false',
  });

  if (options.description) {
    params.set('body', options.description);
  }
  if (options.location) {
    params.set('location', options.location);
  }

  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}

export function generateOffice365CalendarUrl(options: ICSEventOptions): string {
  const startDate =
    options.start instanceof Date ? options.start : new Date(options.start);
  const endDate =
    options.end instanceof Date ? options.end : new Date(options.end);

  const params = new URLSearchParams({
    rru: 'addevent',
    subject: options.title || 'Meeting',
    startdt: startDate.toISOString(),
    enddt: endDate.toISOString(),
    allday: 'false',
  });

  if (options.description) {
    params.set('body', options.description);
  }
  if (options.location) {
    params.set('location', options.location);
  }

  return `https://outlook.office.com/calendar/0/deeplink/compose?${params.toString()}`;
}
