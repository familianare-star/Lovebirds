/**
 * Format distance for display
 * @param miles Distance in miles
 * @returns Formatted string (e.g., "2.5 mi" or "800 ft")
 */
export function formatDistance(miles: number | null | undefined): string | null {
  if (miles === null || miles === undefined) {
    return null;
  }
  
  if (miles < 0.1) {
    return `${Math.round(miles * 5280)} ft`;
  }
  return `${miles.toFixed(1)} mi`;
}
