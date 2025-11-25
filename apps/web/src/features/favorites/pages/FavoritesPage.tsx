import { useFavoritesList } from '../hooks';
import { ActivityCard } from '@/features/activities/components/ActivityCard';
import { Skeleton } from '@/components/ui/skeleton';

export const FavoritesPage = () => {
  const favoritesQuery = useFavoritesList();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-heading text-4xl text-brand-dark dark:text-white">Saved sparks</h1>
        <p className="text-brand-dark/70">
          Revisit the activities you loved or plan to explore soon.
        </p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {favoritesQuery.data
          ?.filter(record => record.activity)
          .map(record => <ActivityCard key={record.id} activity={record.activity} />)}
        {favoritesQuery.isLoading &&
          Array.from({ length: 3 }).map((_, idx) => <Skeleton key={idx} className="h-72" />)}
        {!favoritesQuery.isLoading && !favoritesQuery.data?.length && (
          <p className="text-brand-dark/70">Tap the heart icon on any activity to save it here.</p>
        )}
      </div>
    </div>
  );
};
