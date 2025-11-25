import type { Activity } from '@lovebirds/shared';
import { Heart, MapPin, Star } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useFavoriteMutation } from '@/features/favorites/hooks';
import { Link } from 'wouter';

type Props = {
  activity: Activity;
  isFavorited?: boolean;
};

export const ActivityCard = ({ activity }: Props) => {
  const favoriteMutation = useFavoriteMutation();
  return (
    <Card className="flex flex-col gap-4">
      <div className="relative flex h-56 w-full overflow-hidden rounded-3xl">
        <img
          src={activity.imageUrl}
          alt={activity.title}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <Button
          data-testid={`favorite-activity-${activity.id}`}
          variant="ghost"
          size="icon"
          className="absolute right-4 top-4 bg-white/80 text-rose-500 hover:bg-white"
          disabled={favoriteMutation.isPending}
          onClick={() => favoriteMutation.mutate(activity.id)}
        >
          <Heart className="h-5 w-5" />
        </Button>
        {activity.isPremium && <Badge variant="premium" className="absolute left-4 top-4">Premium</Badge>}
      </div>
      <CardHeader className="mb-0">
        <CardTitle className="flex items-center justify-between font-heading text-2xl">
          {activity.title}
          {activity.aiEnhanced ? <Badge className="ml-2">AI Boosted</Badge> : null}
        </CardTitle>
        <p className="flex items-center text-sm text-brand-dark/60">
          <MapPin className="mr-1 h-4 w-4" />
          {activity.city}, {activity.state}
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-sm text-brand-dark/80 line-clamp-3">{activity.description}</p>
        <div className="flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-wide text-rose-500">
          <span>{activity.category}</span>
          <span>{activity.priceRange}</span>
          {activity.tags?.slice(0, 2).map((tag: string) => (
            <Badge key={tag}>{tag}</Badge>
          ))}
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-amber-500">
            <Star className="h-4 w-4 fill-current" />
            <span className="text-sm">4.9 avg</span>
          </div>
          <Link
            href={`/activities/${activity.id}`}
            className="text-sm font-semibold text-rose-500"
            data-testid={`view-activity-${activity.id}`}
          >
            View details →
          </Link>
        </div>
      </CardContent>
    </Card>
  );
};
