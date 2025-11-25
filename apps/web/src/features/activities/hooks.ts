import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchActivities, fetchActivity, fetchSimilar, fetchReviews, submitReview } from './api';
import { useToast } from '@/components/ui/use-toast';

export const useActivities = (filters: Record<string, string | number | undefined>) => {
  return useInfiniteQuery({
    queryKey: ['activities', filters],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => fetchActivities({ ...filters, page: pageParam }),
    getNextPageParam: lastPage =>
      lastPage.items.length === lastPage.limit ? lastPage.page + 1 : undefined,
  });
};

export const useActivity = (id: number) =>
  useQuery({
    queryKey: ['activity', id],
    queryFn: () => fetchActivity(id),
    enabled: Number.isFinite(id),
  });

export const useSimilarActivities = (id: number) =>
  useQuery({
    queryKey: ['activity', id, 'similar'],
    queryFn: () => fetchSimilar(id),
    enabled: Number.isFinite(id),
  });

export const useReviews = (activityId: number) =>
  useQuery({
    queryKey: ['activity', activityId, 'reviews'],
    queryFn: () => fetchReviews(activityId),
    enabled: Number.isFinite(activityId),
  });

export const useReviewMutation = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: submitReview,
    onSuccess: data => {
      queryClient.invalidateQueries({ queryKey: ['activity', data.activityId, 'reviews'] });
      toast.push({ title: 'Review posted', description: 'Thanks for sharing your thoughts!' });
    },
    onError: () => {
      toast.push({
        title: 'Review failed',
        description: 'Please try again after a moment.',
        variant: 'destructive',
      });
    },
  });
};
