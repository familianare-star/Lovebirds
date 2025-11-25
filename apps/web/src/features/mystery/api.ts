import { apiClient } from '@/lib/api-client';

export type MysteryPayload = {
  city: string;
  budget: number;
  hoursAvailable: number;
  interests: string[];
};

export type MysteryPlan = {
  title: string;
  overview: string;
  timeline: Array<{ time: string; activity: string }>;
  tips: string;
  surpriseFactor: string;
};

export const requestMysteryPlan = (payload: MysteryPayload) =>
  apiClient.post<MysteryPlan>('/mystery', payload);
