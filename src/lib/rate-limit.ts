/**
 * Distributed rate limiter using Upstash Redis
 * Works across serverless function instances
 */

import { Ratelimit } from '@upstash/ratelimit';
import { redis } from './redis';

/**
 * Rate limit result with standard fields
 */
export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

/**
 * Pre-configured rate limiters for different endpoints
 * Uses sliding window algorithm for accurate limiting
 */
export const rateLimiters = {
  // Generate endpoint: 10 requests per minute
  generate: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, '1 m'),
    prefix: 'ratelimit:generate',
    analytics: true,
  }),

  // Settings endpoint: 20 requests per minute
  settings: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(20, '1 m'),
    prefix: 'ratelimit:settings',
    analytics: true,
  }),

  // ICS generation: 50 requests per minute (higher since it's lightweight)
  ics: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(50, '1 m'),
    prefix: 'ratelimit:ics',
    analytics: true,
  }),
};

/**
 * Check rate limit for a given identifier
 * @param limiter - The rate limiter to use
 * @param identifier - Unique identifier (user ID, IP, etc.)
 * @returns Rate limit result with success status and metadata
 */
export async function checkRateLimit(
  limiter: Ratelimit,
  identifier: string
): Promise<RateLimitResult> {
  const result = await limiter.limit(identifier);
  return {
    success: result.success,
    limit: result.limit,
    remaining: result.remaining,
    reset: result.reset,
  };
}
