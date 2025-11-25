import { apiClient } from '@/lib/api-client';

export type PackageRecord = {
  id: number;
  title: string;
  description: string;
  price: string;
  imageUrl: string;
  status: string;
};

export const fetchPackages = () => apiClient.get<PackageRecord[]>('/packages');

export const createPackageCheckout = (packageId: number) =>
  apiClient.post<{ url?: string; sessionId: string }>('/packages/checkout', {
    packageId,
    successUrl: window.location.origin + '/packages?status=success',
    cancelUrl: window.location.href,
  });
