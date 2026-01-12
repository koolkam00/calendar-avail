import {
  generateICS,
  validateICSContent,
  generateDeterministicUID,
  escapeICSText,
  foldLine,
  formatICSDate,
  validateICSOptions,
  generateGoogleCalendarUrl,
  generateOutlookCalendarUrl,
  ICSEventOptions,
} from '../src/lib/ics';

describe('ICS Generation', () => {
  const baseEvent: ICSEventOptions = {
    start: new Date('2024-01-15T10:00:00Z'),
    end: new Date('2024-01-15T11:00:00Z'),
    title: 'Test Meeting',
  };

  describe('generateICS', () => {
    it('generates valid ICS content', () => {
      const ics = generateICS(baseEvent);
      const validation = validateICSContent(ics);

      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('includes required VCALENDAR properties', () => {
      const ics = generateICS(baseEvent);

      expect(ics).toContain('BEGIN:VCALENDAR');
      expect(ics).toContain('VERSION:2.0');
      expect(ics).toContain('PRODID:');
      expect(ics).toContain('END:VCALENDAR');
    });

    it('includes required VEVENT properties', () => {
      const ics = generateICS(baseEvent);

      expect(ics).toContain('BEGIN:VEVENT');
      expect(ics).toContain('UID:');
      expect(ics).toContain('DTSTAMP:');
      expect(ics).toContain('DTSTART:');
      expect(ics).toContain('DTEND:');
      expect(ics).toContain('SUMMARY:Test Meeting');
      expect(ics).toContain('END:VEVENT');
    });

    it('uses CRLF line endings per RFC 5545', () => {
      const ics = generateICS(baseEvent);

      expect(ics).toContain('\r\n');
      // Should not have bare LF without CR
      const withoutCRLF = ics.replace(/\r\n/g, '');
      expect(withoutCRLF).not.toContain('\n');
    });

    it('includes optional fields when provided', () => {
      const ics = generateICS({
        ...baseEvent,
        description: 'Test description',
        location: 'Test Location',
        organizer: 'organizer@example.com',
        organizerName: 'Organizer Name',
      });

      expect(ics).toContain('DESCRIPTION:Test description');
      expect(ics).toContain('LOCATION:Test Location');
      expect(ics).toContain('ORGANIZER');
      expect(ics).toContain('mailto:organizer@example.com');
    });

    it('includes attendees when provided', () => {
      const ics = generateICS({
        ...baseEvent,
        attendees: ['attendee1@example.com', 'attendee2@example.com'],
      });

      expect(ics).toContain('ATTENDEE');
      expect(ics).toContain('mailto:attendee1@example.com');
      expect(ics).toContain('mailto:attendee2@example.com');
    });
  });

  describe('generateDeterministicUID', () => {
    it('generates same UID for same event properties', () => {
      const uid1 = generateDeterministicUID(baseEvent);
      const uid2 = generateDeterministicUID(baseEvent);

      expect(uid1).toBe(uid2);
    });

    it('generates different UIDs for different events', () => {
      const uid1 = generateDeterministicUID(baseEvent);
      const uid2 = generateDeterministicUID({
        ...baseEvent,
        title: 'Different Meeting',
      });

      expect(uid1).not.toBe(uid2);
    });

    it('generates different UIDs for different times', () => {
      const uid1 = generateDeterministicUID(baseEvent);
      const uid2 = generateDeterministicUID({
        ...baseEvent,
        start: new Date('2024-01-15T14:00:00Z'),
      });

      expect(uid1).not.toBe(uid2);
    });

    it('includes domain in UID', () => {
      const uid = generateDeterministicUID(baseEvent, 'test-domain');

      expect(uid).toContain('@test-domain');
    });
  });

  describe('escapeICSText', () => {
    it('escapes backslashes', () => {
      expect(escapeICSText('path\\to\\file')).toBe('path\\\\to\\\\file');
    });

    it('escapes semicolons', () => {
      expect(escapeICSText('item;another')).toBe('item\\;another');
    });

    it('escapes commas', () => {
      expect(escapeICSText('one,two,three')).toBe('one\\,two\\,three');
    });

    it('escapes newlines', () => {
      expect(escapeICSText('line1\nline2')).toBe('line1\\nline2');
      expect(escapeICSText('line1\r\nline2')).toBe('line1\\nline2');
    });
  });

  describe('foldLine', () => {
    it('does not fold short lines', () => {
      const short = 'SHORT LINE';
      expect(foldLine(short)).toBe(short);
    });

    it('folds lines longer than 75 characters', () => {
      const long = 'A'.repeat(100);
      const folded = foldLine(long);

      // Should contain CRLF + space for continuation
      expect(folded).toContain('\r\n ');

      // First line should be 75 chars
      const lines = folded.split('\r\n');
      expect(lines[0]).toHaveLength(75);

      // Continuation lines start with space
      expect(lines[1]).toMatch(/^ /);
    });

    it('preserves total content when unfolded', () => {
      const long = 'DESCRIPTION:' + 'X'.repeat(100);
      const folded = foldLine(long);

      // Remove folding (CRLF + space)
      const unfolded = folded.replace(/\r\n /g, '');
      expect(unfolded).toBe(long);
    });
  });

  describe('formatICSDate', () => {
    it('formats date in UTC format', () => {
      const date = new Date('2024-01-15T10:30:45Z');
      const formatted = formatICSDate(date);

      expect(formatted).toBe('20240115T103045Z');
    });

    it('pads single digits with zeros', () => {
      const date = new Date('2024-01-05T09:05:05Z');
      const formatted = formatICSDate(date);

      expect(formatted).toBe('20240105T090505Z');
    });
  });

  describe('validateICSOptions', () => {
    it('throws if start is missing', () => {
      expect(() => validateICSOptions({ end: new Date() })).toThrow(
        'Start time is required'
      );
    });

    it('throws if end is missing', () => {
      expect(() => validateICSOptions({ start: new Date() })).toThrow(
        'End time is required'
      );
    });

    it('throws if end is before start', () => {
      expect(() =>
        validateICSOptions({
          start: new Date('2024-01-15T11:00:00Z'),
          end: new Date('2024-01-15T10:00:00Z'),
        })
      ).toThrow('End time must be after start time');
    });

    it('throws for invalid date format', () => {
      expect(() =>
        validateICSOptions({
          start: 'invalid-date',
          end: new Date(),
        })
      ).toThrow('Invalid start time format');
    });

    it('does not throw for valid options', () => {
      expect(() => validateICSOptions(baseEvent)).not.toThrow();
    });
  });

  describe('validateICSContent', () => {
    it('validates correct ICS content', () => {
      const ics = generateICS(baseEvent);
      const result = validateICSContent(ics);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('detects missing BEGIN:VCALENDAR', () => {
      const invalid = 'VERSION:2.0\r\nEND:VCALENDAR\r\n';
      const result = validateICSContent(invalid);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Missing BEGIN:VCALENDAR');
    });

    it('detects missing VERSION', () => {
      const invalid =
        'BEGIN:VCALENDAR\r\nPRODID:-//Test//EN\r\nEND:VCALENDAR\r\n';
      const result = validateICSContent(invalid);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        'Missing or invalid VERSION (must be 2.0)'
      );
    });

    it('detects mismatched VEVENT tags', () => {
      const invalid =
        'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Test//EN\r\nBEGIN:VEVENT\r\nEND:VCALENDAR\r\n';
      const result = validateICSContent(invalid);

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('Mismatched VEVENT'))).toBe(
        true
      );
    });

    it('warns about LF-only line endings', () => {
      const lfOnly =
        'BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Test//EN\nEND:VCALENDAR\n';
      const result = validateICSContent(lfOnly);

      expect(result.warnings.some((w) => w.includes('CRLF'))).toBe(true);
    });
  });

  describe('Calendar URL generators', () => {
    it('generates valid Google Calendar URL', () => {
      const url = generateGoogleCalendarUrl(baseEvent);

      expect(url).toContain('calendar.google.com');
      expect(url).toContain('action=TEMPLATE');
      expect(url).toContain('text=Test+Meeting');
      expect(url).toContain('dates=');
    });

    it('generates valid Outlook Calendar URL', () => {
      const url = generateOutlookCalendarUrl(baseEvent);

      expect(url).toContain('outlook.live.com');
      expect(url).toContain('rru=addevent');
      expect(url).toContain('subject=Test+Meeting');
    });

    it('includes optional fields in URLs', () => {
      const event: ICSEventOptions = {
        ...baseEvent,
        description: 'Test Description',
        location: 'Test Location',
      };

      const googleUrl = generateGoogleCalendarUrl(event);
      expect(googleUrl).toContain('details=Test+Description');
      expect(googleUrl).toContain('location=Test+Location');

      const outlookUrl = generateOutlookCalendarUrl(event);
      expect(outlookUrl).toContain('body=Test+Description');
      expect(outlookUrl).toContain('location=Test+Location');
    });
  });
});
