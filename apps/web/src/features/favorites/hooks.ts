import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchFavorites, toggleFavorite } from './api';
import { useToast } from '@/components/ui/use-toast';

export const useFavoritesList = () =>
  useQuery({
    queryKey: ['favorites'],
    queryFn: fetchFavorites,
  });

export const useFavoriteMutation = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: toggleFavorite,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      toast.push({ title: 'Favorites updated', description: 'Saved to your love list!' });
    },
    onError: () =>
      toast.push({
        title: 'Unable to favorite',
        description: 'Please sign in or try again later.',
        variant: 'destructive',
      }),
  });
};
