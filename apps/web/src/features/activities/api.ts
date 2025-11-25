import type { Activity, Review } from '@lovebirds/shared';
import { apiClient } from '@/lib/api-client';

export type ActivitiesResponse = {
  items: Activity[];
  page: number;
  limit: number;
};

export const fetchActivities = (params: Record<string, string | number | undefined>) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') query.append(key, String(value));
  });
  return apiClient.get<ActivitiesResponse>(`/activities?${query.toString()}`);
};

export const fetchActivity = (id: number) => apiClient.get<Activity>(`/activities/${id}`);

export const fetchSimilar = (id: number) =>
  apiClient.get<Activity[]>(`/activities/${id}/similar`);

export const fetchReviews = (activityId: number) =>
  apiClient.get<Review[]>(`/activities/${activityId}/reviews`);

export const submitReview = (data: { activityId: number; rating: number; comment: string }) =>
  apiClient.post<Review>('/activities/reviews', data);
