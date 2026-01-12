import { getCalendarEvents } from '../src/lib/graph';

// Mock fetch globally
global.fetch = jest.fn();

describe('getCalendarEvents', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should fetch calendar events successfully', async () => {
    const mockEvents = [
      {
        subject: 'Test Meeting',
        start: { dateTime: '2024-01-08T10:00:00' },
        end: { dateTime: '2024-01-08T11:00:00' },
      },
    ];

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ value: mockEvents }),
    });

    const events = await getCalendarEvents(
      'fake-token',
      '2024-01-08T00:00:00Z',
      '2024-01-08T23:59:59Z'
    );

    expect(events).toEqual(mockEvents);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('graph.microsoft.com'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer fake-token',
        }),
      })
    );
  });

  it('should include correct query parameters', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ value: [] }),
    });

    await getCalendarEvents(
      'fake-token',
      '2024-01-08T00:00:00Z',
      '2024-01-08T23:59:59Z'
    );

    const callUrl = (global.fetch as jest.Mock).mock.calls[0][0];
    // Parameters are URL-encoded by URLSearchParams
    expect(callUrl).toContain('startDateTime=2024-01-08T00%3A00%3A00Z');
    expect(callUrl).toContain('endDateTime=2024-01-08T23%3A59%3A59Z');
    expect(callUrl).toContain('%24select=subject%2Cstart%2Cend');
  });

  it('should throw error on 401 authentication failure', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      json: async () => ({
        error: { message: 'Invalid token' },
      }),
    });

    await expect(
      getCalendarEvents(
        'invalid-token',
        '2024-01-08T00:00:00Z',
        '2024-01-08T23:59:59Z'
      )
    ).rejects.toThrow('Microsoft authentication expired');
  });

  it('should throw error with detailed message on API failure', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
      json: async () => ({
        error: { message: 'Something went wrong' },
      }),
    });

    await expect(
      getCalendarEvents(
        'fake-token',
        '2024-01-08T00:00:00Z',
        '2024-01-08T23:59:59Z'
      )
    ).rejects.toThrow('Graph API Error: Something went wrong');
  });

  it('should handle JSON parse error in error response', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
      json: async () => {
        throw new Error('Invalid JSON');
      },
    });

    await expect(
      getCalendarEvents(
        'fake-token',
        '2024-01-08T00:00:00Z',
        '2024-01-08T23:59:59Z'
      )
    ).rejects.toThrow('Graph API Error: Internal Server Error');
  });

  it('should set correct headers including timezone preference', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ value: [] }),
    });

    await getCalendarEvents(
      'fake-token',
      '2024-01-08T00:00:00Z',
      '2024-01-08T23:59:59Z'
    );

    const headers = (global.fetch as jest.Mock).mock.calls[0][1].headers;
    expect(headers.Authorization).toBe('Bearer fake-token');
    expect(headers.Prefer).toBe('outlook.timezone="UTC"');
  });

  it('should return empty array when no events found', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ value: [] }),
    });

    const events = await getCalendarEvents(
      'fake-token',
      '2024-01-08T00:00:00Z',
      '2024-01-08T23:59:59Z'
    );

    expect(events).toEqual([]);
  });
});
