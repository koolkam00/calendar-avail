/**
 * Utility functions for handling user preferences
 */

/**
 * Parse workDays from string or array format
 * Handles the JSON string storage format used in the database
 */
export function parseWorkDays(workDays: string | number[] | null | undefined): number[] {
  const defaultDays = [1, 2, 3, 4, 5]; // Monday-Friday

  if (!workDays) return defaultDays;
  if (Array.isArray(workDays)) return workDays;

  try {
    const parsed = JSON.parse(workDays);
    if (Array.isArray(parsed) && parsed.every((d) => typeof d === 'number' && d >= 0 && d <= 6)) {
      return parsed;
    }
    return defaultDays;
  } catch {
    return defaultDays;
  }
}

/**
 * Serialize workDays array to JSON string for database storage
 */
export function serializeWorkDays(workDays: number[]): string {
  return JSON.stringify(workDays.filter((d) => d >= 0 && d <= 6).sort((a, b) => a - b));
}
