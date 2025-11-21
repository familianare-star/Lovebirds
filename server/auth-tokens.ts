import jwt from 'jsonwebtoken';

// JWT token configuration
const TOKEN_SECRET = process.env.SESSION_SECRET!; // Reuse session secret for JWT signing
const TOKEN_EXPIRY = '7d'; // 7 days to match session TTL

export interface TokenPayload {
  sub: string; // User ID
  email: string;
  firstName?: string;
  lastName?: string;
  exp?: number;
}

/**
 * Generate a signed JWT token for a user
 * Used as Safari fallback when cookies are blocked by ITP
 */
export function generateAuthToken(payload: TokenPayload): string {
  return jwt.sign(payload, TOKEN_SECRET, {
    expiresIn: TOKEN_EXPIRY,
    issuer: 'lovebirds.agency',
    audience: 'lovebirds-app',
  });
}

/**
 * Verify and decode a JWT token
 * Returns the payload if valid, null if invalid/expired
 */
export function verifyAuthToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, TOKEN_SECRET, {
      issuer: 'lovebirds.agency',
      audience: 'lovebirds-app',
    }) as TokenPayload;
    
    return decoded;
  } catch (error) {
    // Token invalid or expired
    console.error('[Token Verify] Failed:', error instanceof Error ? error.message : 'Unknown error');
    return null;
  }
}

/**
 * Extract Bearer token from Authorization header
 */
export function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  
  return authHeader.substring(7); // Remove 'Bearer ' prefix
}
