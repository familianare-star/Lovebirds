import { useMemo, useState } from 'react';
import { ActivityCard } from '../components/ActivityCard';
import { ActivityFilters, type FilterValues } from '../components/ActivityFilters';
import { useActivities } from '../hooks';
import { InfiniteScrollSentinel } from '@/components/InfiniteScrollSentinel';
import { Skeleton } from '@/components/ui/skeleton';

export const ActivitiesPage = () => {
  const [filters, setFilters] = useState<FilterValues>({});
  const activitiesQuery = useActivities(filters);

  const activities = useMemo(
    () => activitiesQuery.data?.pages.flatMap(page => page.items) ?? [],
    [activitiesQuery.data],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-4xl text-brand-dark dark:text-white">Discover magic</h1>
        <p className="text-brand-dark/70">
          Filter by vibe, budget, or city. Every activity is curated for unforgettable date nights.
        </p>
      </div>
      <ActivityFilters onChange={setFilters} defaultValues={filters} />
      <section className="grid gap-6 md:grid-cols-2">
        {activities.map(activity => (
          <ActivityCard key={activity.id} activity={activity} />
        ))}
        {activitiesQuery.isLoading &&
          Array.from({ length: 4 }).map((_, idx) => <Skeleton key={idx} className="h-72" />)}
      </section>
      <InfiniteScrollSentinel
        onVisible={() => activitiesQuery.fetchNextPage()}
        disabled={!activitiesQuery.hasNextPage}
      />
    </div>
  );
};
