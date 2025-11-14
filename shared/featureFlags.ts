/**
 * Feature Flags Configuration
 * 
 * Centralized feature flags for enabling/disabling features across the application.
 * Accessible from both frontend and backend.
 */

export const FEATURE_FLAGS = {
  /**
   * Promo Codes & Revenue Tracking
   * 
   * Enables partner promo code creation and offline revenue tracking.
   * When enabled, admins can:
   * - Create promotional codes for partners
   * - Track transactions from POS systems (requires webhook integration)
   * - Monitor revenue share for offline sales
   * 
   * When disabled:
   * - UI hidden from admin dashboard
   * - React Query hooks disabled (no network calls)
   * - Backend APIs remain functional (admin-only access)
   * 
   * To re-enable:
   * 1. Set PROMO_CODES to true
   * 2. Implement POS webhook integration (Square, Toast, etc.)
   * 3. Add partner documentation for code usage
   * 4. Test end-to-end flow with real transactions
   * 
   * @default false
   */
  PROMO_CODES: false,
} as const;

export type FeatureFlags = typeof FEATURE_FLAGS;
