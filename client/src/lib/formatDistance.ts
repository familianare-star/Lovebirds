/**
 * Format distance for display
 * @param kilometers Distance in kilometers
 * @returns Formatted string (e.g., "2.5 km" or "500 m")
 */
export function formatDistance(kilometers: number | null | undefined): string | null {
  if (kilometers === null || kilometers === undefined) {
    return null;
  }
  
  if (kilometers < 1) {
    return `${Math.round(kilometers * 1000)} m`;
  }
  return `${kilometers.toFixed(1)} km`;
}
