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
  if (typeof window === 'undefined') {
    console.log('[Auth Token - Safari Debug] Window is undefined (SSR context)');
    return null;
  }
  
  const hash = window.location.hash;
  console.log('[Auth Token - Safari Debug] Current URL hash:', hash || '(empty)');
  console.log('[Auth Token - Safari Debug] Full URL:', window.location.href);
  console.log('[Auth Token - Safari Debug] User Agent:', navigator.userAgent);
  
  if (!hash) {
    console.log('[Auth Token - Safari Debug] No hash found in URL');
    return null;
  }
  
  const match = hash.match(/[#&]auth_token=([^&]+)/);
  if (match && match[1]) {
    const token = match[1];
    console.log('[Auth Token - Safari Debug] ✅ Token extracted successfully, length:', token.length);
    console.log('[Auth Token - Safari Debug] Token preview:', token.substring(0, 20) + '...');
    
    // Store immediately before clearing hash
    try {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
      console.log('[Auth Token - Safari Debug] ✅ Token stored in localStorage');
      
      // Verify storage worked
      const stored = localStorage.getItem(AUTH_TOKEN_KEY);
      if (stored === token) {
        console.log('[Auth Token - Safari Debug] ✅ Storage verified - token retrieval successful');
      } else {
        console.error('[Auth Token - Safari Debug] ❌ Storage verification FAILED - retrieved:', stored);
      }
    } catch (error) {
      console.error('[Auth Token - Safari Debug] ❌ Failed to store token:', error);
    }
    
    // Clear the hash from URL without triggering navigation
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    console.log('[Auth Token - Safari Debug] Hash cleared from URL');
    return token;
  }
  
  console.log('[Auth Token - Safari Debug] ❌ Hash exists but no auth_token found. Hash:', hash);
  return null;
}
