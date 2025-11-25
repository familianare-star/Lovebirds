import { apiClient } from '@/lib/api-client';
import type { Activity } from '@lovebirds/shared';

export type FavoriteRecord = {
  id: number;
  createdAt?: string | null;
  activity: Activity;
};

export const fetchFavorites = () => apiClient.get<FavoriteRecord[]>('/favorites');

export const toggleFavorite = (activityId: number) =>
  apiClient.post<{ favorited: boolean }>('/favorites', { activityId });
