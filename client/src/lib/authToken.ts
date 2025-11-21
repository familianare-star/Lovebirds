/**
 * Client-side auth token management for Safari fallback authentication
 * When Safari blocks cookies, we use JWT tokens instead
 */

const AUTH_TOKEN_KEY = 'lovebirds_auth_token';

/**
 * Store auth token in localStorage
 */
export function setAuthToken(token: string): void {
  try {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    console.log('[Auth Token] Token stored in localStorage');
  } catch (error) {
    console.error('[Auth Token] Failed to store token:', error);
  }
}

/**
 * Get auth token from localStorage
 */
export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch (error) {
    console.error('[Auth Token] Failed to retrieve token:', error);
    return null;
  }
}

/**
 * Remove auth token from localStorage (logout)
 */
export function clearAuthToken(): void {
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    console.log('[Auth Token] Token cleared from localStorage');
  } catch (error) {
    console.error('[Auth Token] Failed to clear token:', error);
  }
}

/**
 * Check if auth token exists
 */
export function hasAuthToken(): boolean {
  return getAuthToken() !== null;
}

/**
 * Extract token from URL hash fragment (#auth_token=xxx)
 * Used after OAuth redirect when Safari blocks cookies
 */
export function extractTokenFromHash(): string | null {
  if (typeof window === 'undefined') return null;
  
  const hash = window.location.hash;
  if (!hash) return null;
  
  const match = hash.match(/[#&]auth_token=([^&]+)/);
  if (match && match[1]) {
    console.log('[Auth Token] Extracted token from URL hash');
    // Clear the hash from URL without triggering navigation
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    return match[1];
  }
  
  return null;
}
