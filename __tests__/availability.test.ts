import { computeAvailableSlots } from '../src/lib/availability';

describe('computeAvailableSlots', () => {
  const baseConfig = {
    durationMinutes: 60,
    workStartHelper: '09:00',
    workEndHelper: '17:00',
    workDays: [1, 2, 3, 4, 5], // Mon-Fri
    timezone: 'America/New_York',
  };

  it('should return empty array when no working days in range', () => {
    // Use dates that are Saturday/Sunday in EST timezone
    // Jan 13, 2024 is Saturday, Jan 14 is Sunday
    // Start at noon EST to avoid timezone boundary issues
    const rangeStart = new Date('2024-01-13T17:00:00Z'); // Noon EST on Saturday
    const rangeEnd = new Date('2024-01-15T04:59:59Z'); // Just before Monday in EST
    const events: any[] = [];

    const config = {
      ...baseConfig,
      workDays: [1, 2, 3, 4, 5], // Mon-Fri only
    };

    const slots = computeAvailableSlots(rangeStart, rangeEnd, events, config);

    // Should have no slots on weekend when work days are Mon-Fri
    expect(slots.length).toBe(0);
  });

  it('should generate slots for a full working day with no events', () => {
    const rangeStart = new Date('2024-01-08T00:00:00Z'); // Monday
    const rangeEnd = new Date('2024-01-08T23:59:59Z');
    const events: any[] = [];

    const slots = computeAvailableSlots(
      rangeStart,
      rangeEnd,
      events,
      baseConfig
    );

    expect(slots.length).toBeGreaterThan(0);
    // Should have multiple 60-minute slots between 9 AM and 5 PM
    expect(slots.length).toBeGreaterThanOrEqual(7); // At least 7 hours worth
  });

  it('should exclude time blocked by events', () => {
    const rangeStart = new Date('2024-01-08T00:00:00Z'); // Monday
    const rangeEnd = new Date('2024-01-08T23:59:59Z');

    // Event from 10 AM to 11 AM EST
    const events = [
      {
        subject: 'Blocked Meeting',
        start: { dateTime: '2024-01-08T10:00:00' },
        end: { dateTime: '2024-01-08T11:00:00' },
      },
    ];

    const slots = computeAvailableSlots(
      rangeStart,
      rangeEnd,
      events,
      baseConfig
    );

    // Verify no slots overlap with the 10-11 AM block
    for (const slot of slots) {
      const slotStart = slot.start.getTime();
      const slotEnd = slot.end.getTime();
      const eventStart = new Date('2024-01-08T10:00:00Z').getTime();
      const eventEnd = new Date('2024-01-08T11:00:00Z').getTime();

      // Slots should not overlap with the event
      const overlaps =
        (slotStart >= eventStart && slotStart < eventEnd) ||
        (slotEnd > eventStart && slotEnd <= eventEnd) ||
        (slotStart <= eventStart && slotEnd >= eventEnd);

      expect(overlaps).toBe(false);
    }
  });

  it('should respect custom duration', () => {
    const rangeStart = new Date('2024-01-08T00:00:00Z'); // Monday
    const rangeEnd = new Date('2024-01-08T23:59:59Z');
    const events: any[] = [];

    const config = {
      ...baseConfig,
      durationMinutes: 30, // 30-minute slots
    };

    const slots = computeAvailableSlots(rangeStart, rangeEnd, events, config);

    // All slots should be exactly 30 minutes
    for (const slot of slots) {
      const durationMs = slot.end.getTime() - slot.start.getTime();
      const durationMinutes = durationMs / (1000 * 60);
      expect(durationMinutes).toBe(30);
    }
  });

  it('should respect custom working hours', () => {
    const rangeStart = new Date('2024-01-08T00:00:00Z'); // Monday
    const rangeEnd = new Date('2024-01-08T23:59:59Z');
    const events: any[] = [];

    const config = {
      ...baseConfig,
      workStartHelper: '10:00',
      workEndHelper: '14:00', // 10 AM to 2 PM
    };

    const slots = computeAvailableSlots(rangeStart, rangeEnd, events, config);

    expect(slots.length).toBeGreaterThan(0);

    // All slots should be within working hours (in UTC based on EST conversion)
    for (const slot of slots) {
      const hour = new Date(
        slot.start.toLocaleString('en-US', { timeZone: 'America/New_York' })
      ).getHours();
      expect(hour).toBeGreaterThanOrEqual(10);
      expect(hour).toBeLessThan(14);
    }
  });

  it('should handle multiple events in a day', () => {
    const rangeStart = new Date('2024-01-08T00:00:00Z'); // Monday
    const rangeEnd = new Date('2024-01-08T23:59:59Z');

    // Multiple events throughout the day
    const events = [
      {
        subject: 'Morning Meeting',
        start: { dateTime: '2024-01-08T09:00:00' },
        end: { dateTime: '2024-01-08T10:00:00' },
      },
      {
        subject: 'Lunch',
        start: { dateTime: '2024-01-08T12:00:00' },
        end: { dateTime: '2024-01-08T13:00:00' },
      },
      {
        subject: 'Afternoon Meeting',
        start: { dateTime: '2024-01-08T15:00:00' },
        end: { dateTime: '2024-01-08T16:00:00' },
      },
    ];

    const slots = computeAvailableSlots(
      rangeStart,
      rangeEnd,
      events,
      baseConfig
    );

    // Should still have some slots available
    expect(slots.length).toBeGreaterThan(0);

    // Verify no overlaps with any event
    for (const slot of slots) {
      for (const event of events) {
        const slotStart = slot.start.getTime();
        const slotEnd = slot.end.getTime();
        const eventStart = new Date(event.start.dateTime + 'Z').getTime();
        const eventEnd = new Date(event.end.dateTime + 'Z').getTime();

        const overlaps =
          (slotStart >= eventStart && slotStart < eventEnd) ||
          (slotEnd > eventStart && slotEnd <= eventEnd) ||
          (slotStart <= eventStart && slotEnd >= eventEnd);

        expect(overlaps).toBe(false);
      }
    }
  });

  it('should handle multi-day ranges', () => {
    const rangeStart = new Date('2024-01-08T00:00:00Z'); // Monday
    const rangeEnd = new Date('2024-01-10T23:59:59Z'); // Wednesday
    const events: any[] = [];

    const slots = computeAvailableSlots(
      rangeStart,
      rangeEnd,
      events,
      baseConfig
    );

    expect(slots.length).toBeGreaterThan(0);

    // Should have slots across multiple days
    const uniqueDays = new Set(
      slots.map((slot) => slot.start.toISOString().split('T')[0])
    );
    expect(uniqueDays.size).toBeGreaterThanOrEqual(2);
  });

  it('should return slots in chronological order', () => {
    const rangeStart = new Date('2024-01-08T00:00:00Z'); // Monday
    const rangeEnd = new Date('2024-01-10T23:59:59Z'); // Wednesday
    const events: any[] = [];

    const slots = computeAvailableSlots(
      rangeStart,
      rangeEnd,
      events,
      baseConfig
    );

    // Verify slots are in chronological order
    for (let i = 1; i < slots.length; i++) {
      expect(slots[i].start.getTime()).toBeGreaterThanOrEqual(
        slots[i - 1].end.getTime()
      );
    }
  });

  it('should handle edge case of very short working hours', () => {
    const rangeStart = new Date('2024-01-08T00:00:00Z'); // Monday
    const rangeEnd = new Date('2024-01-08T23:59:59Z');
    const events: any[] = [];

    const config = {
      ...baseConfig,
      workStartHelper: '09:00',
      workEndHelper: '10:00', // Only 1 hour
    };

    const slots = computeAvailableSlots(rangeStart, rangeEnd, events, config);

    // Should have exactly one 60-minute slot (or none if it doesn't fit)
    expect(slots.length).toBeLessThanOrEqual(1);
  });

  it('should handle timezone correctly', () => {
    const rangeStart = new Date('2024-01-08T00:00:00Z'); // Monday
    const rangeEnd = new Date('2024-01-08T23:59:59Z');
    const events: any[] = [];

    const configPST = {
      ...baseConfig,
      timezone: 'America/Los_Angeles', // PST is 3 hours behind EST
    };

    const slotsPST = computeAvailableSlots(
      rangeStart,
      rangeEnd,
      events,
      configPST
    );

    expect(slotsPST.length).toBeGreaterThan(0);

    // Verify slots are during working hours in PST
    for (const slot of slotsPST) {
      const hour = new Date(
        slot.start.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })
      ).getHours();
      expect(hour).toBeGreaterThanOrEqual(9);
      expect(hour).toBeLessThan(17);
    }
  });
});
