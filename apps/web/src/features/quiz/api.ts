import { apiClient } from '@/lib/api-client';
import type { Activity } from '@lovebirds/shared';

export type QuizAnswer = {
  questionId: string;
  answer: string;
};

export type QuizResult = {
  categories: string[];
  recommendations: Activity[];
};

export const submitQuiz = (answers: QuizAnswer[]) =>
  apiClient.post<QuizResult>('/quiz', { answers });
