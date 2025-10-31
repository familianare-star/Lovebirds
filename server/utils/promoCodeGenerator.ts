export function generatePromoCode(businessName: string): string {
  const cleanName = businessName
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
  
  const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
  
  return `LB-${cleanName}-${randomSuffix}`;
}

export function calculateRevenueShare(amount: number, percentage: number): number {
  return Math.round((amount * percentage) / 100);
}
