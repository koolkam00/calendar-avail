import { prisma } from './prisma';
import { acquireLock, releaseLock } from './redis';

export interface RefreshTokenResult {
  accessToken: string;
  expiresAt: number;
  refreshToken?: string;
}

/**
 * Wait for another instance to complete token refresh
 * Polls the database to check if the token was updated
 * @param accountId - The account ID
 * @param maxWaitMs - Maximum time to wait in milliseconds
 * @returns The new access token if refresh completed, null if timeout
 */
async function waitForRefresh(
  accountId: string,
  maxWaitMs = 5000
): Promise<string | null> {
  const start = Date.now();
  const bufferSeconds = 300; // 5 minutes

  while (Date.now() - start < maxWaitMs) {
    // Check if someone else completed the refresh
    const account = await prisma.account.findUnique({
      where: { id: accountId },
      select: { access_token: true, expires_at: true },
    });

    const now = Math.floor(Date.now() / 1000);
    if (account && account.expires_at && account.expires_at > now + bufferSeconds) {
      // Token was refreshed by another instance
      return account.access_token;
    }

    // Wait a bit before checking again
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  return null;
}

/**
 * Refresh Microsoft OAuth token using refresh_token
 * @param accountId - The account ID to refresh
 * @returns Updated token information
 */
export async function refreshMicrosoftToken(
  accountId: string
): Promise<RefreshTokenResult> {
  const account = await prisma.account.findUnique({
    where: { id: accountId },
  });

  if (!account || !account.refresh_token) {
    throw new Error('No refresh token available');
  }

  const tenantId =
    process.env.AUTH_MICROSOFT_ENTRA_ID_TENANT_ID || 'common';
  const tokenUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`;

  const params = new URLSearchParams({
    client_id: process.env.AUTH_MICROSOFT_ENTRA_ID_ID || '',
    client_secret: process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET || '',
    grant_type: 'refresh_token',
    refresh_token: account.refresh_token,
  });

  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    if (process.env.NODE_ENV === 'development') {
      console.error('Token refresh failed:', errorData);
    }
    throw new Error('Failed to refresh access token');
  }

  const data = await response.json();

  // Calculate expiry time (current time + expires_in seconds)
  const expiresAt = Math.floor(Date.now() / 1000) + (data.expires_in || 3600);

  // Update account with new tokens
  await prisma.account.update({
    where: { id: accountId },
    data: {
      access_token: data.access_token,
      expires_at: expiresAt,
      refresh_token: data.refresh_token || account.refresh_token,
      refresh_token_expires_in: data.refresh_token_expires_in,
    },
  });

  return {
    accessToken: data.access_token,
    expiresAt,
    refreshToken: data.refresh_token,
  };
}

/**
 * Get valid access token, refreshing if necessary
 * Uses distributed Redis locking to prevent concurrent refresh attempts
 * across multiple serverless instances
 * @param accountId - The account ID
 * @returns Valid access token
 */
export async function getValidAccessToken(accountId: string): Promise<string> {
  const account = await prisma.account.findUnique({
    where: { id: accountId },
  });

  if (!account || !account.access_token) {
    throw new Error('No access token found');
  }

  // Check if token is expired or about to expire (5 minute buffer)
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = account.expires_at || 0;
  const bufferSeconds = 300; // 5 minutes

  if (expiresAt - now >= bufferSeconds) {
    // Token is still valid
    return account.access_token;
  }

  // Token expired or about to expire, need to refresh
  const lockKey = `token-refresh-lock:${accountId}`;

  // Try to acquire distributed lock
  const acquired = await acquireLock(lockKey, 30);

  if (!acquired) {
    // Another instance is refreshing, wait for it to complete
    const token = await waitForRefresh(accountId);
    if (token) {
      return token;
    }
    throw new Error('Token refresh timeout - another instance may have failed');
  }

  try {
    const result = await refreshMicrosoftToken(accountId);
    return result.accessToken;
  } finally {
    // Always release the lock
    await releaseLock(lockKey);
  }
}
