import { useState } from 'react';
import { useRoute } from 'wouter';
import { ShieldCheck, Link as LinkIcon, Phone } from 'lucide-react';
import { useActivity, useSimilarActivities, useReviews, useReviewMutation } from '../hooks';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPreview } from '@/components/MapPreview';
import { RatingStars } from '@/components/RatingStars';
import { Textarea } from '@/components/ui/textarea';
import { ActivityCard } from '../components/ActivityCard';
import { useFavoriteMutation } from '@/features/favorites/hooks';
import { Skeleton } from '@/components/ui/skeleton';

export const ActivityDetailPage = () => {
  const [, params] = useRoute('/activities/:id');
  const id = Number(params?.id);
  const activityQuery = useActivity(id);
  const similarQuery = useSimilarActivities(id);
  const reviewsQuery = useReviews(id);
  const reviewMutation = useReviewMutation();
  const favoriteMutation = useFavoriteMutation();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const activity = activityQuery.data;

  const submitReview = () => {
    if (!activity) return;
    reviewMutation.mutate({ activityId: activity.id, rating, comment });
    setComment('');
  };

  if (activityQuery.isLoading) {
    return <Skeleton className="h-[70vh]" />;
  }

  if (!activity) {
    return <p className="text-center text-brand-dark/70">Activity not found.</p>;
  }

  const latitude = activity.latitude ? Number(activity.latitude) : undefined;
  const longitude = activity.longitude ? Number(activity.longitude) : undefined;

  return (
    <div className="space-y-8">
      <header className="grid gap-6 md:grid-cols-[2fr,1fr]">
        <div className="space-y-4">
          <img
            src={activity.imageUrl}
            alt={activity.title}
            className="h-96 w-full rounded-3xl object-cover"
          />
          <div className="flex flex-wrap gap-3">
            <Button
              data-testid="detail-favorite"
              variant="primary"
              disabled={favoriteMutation.isPending}
              onClick={() => favoriteMutation.mutate(activity.id)}
            >
              Save to favorites
            </Button>
            {activity.websiteUrl && (
              <Button
                asChild
                variant="outline"
                data-testid="detail-website"
              >
                <a href={activity.websiteUrl} target="_blank" rel="noreferrer">
                  <LinkIcon className="mr-2 h-4 w-4" />
                  Visit website
                </a>
              </Button>
            )}
            <Button
              variant="ghost"
              data-testid="claim-business"
            >
              Claim your business
            </Button>
          </div>
        </div>
        <Card className="space-y-4">
          <CardHeader>
            <Badge variant="success" className="w-fit">
              {activity.category}
            </Badge>
            <CardTitle className="mt-2 flex items-center gap-2 text-3xl">
              {activity.title}
              {activity.partnerBusinessId ? (
                <Badge className="flex items-center gap-1 text-xs">
                  <ShieldCheck className="h-4 w-4" />
                  Verified partner
                </Badge>
              ) : null}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-brand-dark/80">{activity.description}</p>
            <div className="grid gap-3 text-sm">
              <div className="flex justify-between">
                <span>Best time</span>
                <span className="font-semibold">{activity.bestTimeToGo ?? 'Anytime'}</span>
              </div>
              <div className="flex justify-between">
                <span>Duration</span>
                <span className="font-semibold">{activity.duration ?? 'Flexible'}</span>
              </div>
              <div className="flex justify-between">
                <span>Price range</span>
                <span className="font-semibold">{activity.priceRange ?? '$$'}</span>
              </div>
              {activity.phoneNumber ? (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-rose-400" />
                  <a href={`tel:${activity.phoneNumber}`} className="font-semibold">
                    {activity.phoneNumber}
                  </a>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Where you'll meet</CardTitle>
            <p className="text-sm text-brand-dark/70">{activity.address}</p>
          </CardHeader>
          <CardContent>
            <MapPreview latitude={latitude} longitude={longitude} label={activity.title} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle data-testid="review-title">Share your experience</CardTitle>
            <p className="text-sm text-brand-dark/70">
              Reviews unlock bonus points for the leaderboard.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <RatingStars rating={rating} editable onChange={setRating} />
            <Textarea
              placeholder="Tell the flock how it went..."
              value={comment}
              onChange={event => setComment(event.target.value)}
              data-testid="review-comment"
            />
            <Button
              variant="primary"
              onClick={submitReview}
              data-testid="submit-review"
              disabled={reviewMutation.isPending}
            >
              Post review
            </Button>
          </CardContent>
        </Card>
      </div>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl">Recent reviews</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {reviewsQuery.data?.map(review => (
            <Card key={review.id}>
              <CardHeader>
                <RatingStars rating={review.rating} size={16} />
                <p className="text-sm text-brand-dark/60">
                  {new Date(review.createdAt ?? '').toLocaleDateString()}
                </p>
              </CardHeader>
              <CardContent>{review.comment}</CardContent>
            </Card>
          ))}
          {!reviewsQuery.data?.length && (
            <p className="text-sm text-brand-dark/70">Be the first to leave love!</p>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-2xl">Similar adventures</h2>
          <Button variant="ghost" asChild data-testid="see-more-similar">
            <a href="/discover">View all</a>
          </Button>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {similarQuery.data?.map(activity => (
            <ActivityCard key={activity.id} activity={activity} />
          ))}
        </div>
      </section>
    </div>
  );
};
