import { Redis } from '@upstash/redis';

/**
 * Upstash Redis client singleton
 * Uses REST API for serverless compatibility
 */

// Validate environment variables
if (!process.env.UPSTASH_REDIS_REST_URL) {
  console.warn(
    'UPSTASH_REDIS_REST_URL is not set. Redis features will not work.'
  );
}

if (!process.env.UPSTASH_REDIS_REST_TOKEN) {
  console.warn(
    'UPSTASH_REDIS_REST_TOKEN is not set. Redis features will not work.'
  );
}

export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || '',
});

/**
 * Acquire a distributed lock using Redis SETNX
 * @param key - Lock key
 * @param ttlSeconds - Time-to-live for the lock
 * @returns true if lock was acquired
 */
export async function acquireLock(
  key: string,
  ttlSeconds = 30
): Promise<boolean> {
  const result = await redis.set(key, '1', { nx: true, ex: ttlSeconds });
  return result === 'OK';
}

/**
 * Release a distributed lock
 * @param key - Lock key to release
 */
export async function releaseLock(key: string): Promise<void> {
  await redis.del(key);
}
