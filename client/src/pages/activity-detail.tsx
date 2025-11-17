import { useEffect, useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, MapPin, Heart, Star, ListPlus } from "lucide-react";
import type { ActivityWithCategory, Favorite, Wishlist, ReviewWithUser, User } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useRecaptcha } from "@/hooks/useRecaptcha";
import { formatDistanceToNow } from "date-fns";
import { ShareButtons } from "@/components/share-buttons";
import { SocialFooter } from "@/components/social-footer";
import { SEO } from "@/components/SEO";

export default function ActivityDetail() {
  const [, params] = useRoute("/activity/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { executeRecaptcha } = useRecaptcha();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [imageError, setImageError] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const activityId = params?.id;

  const { data: user } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    enabled: isAuthenticated,
  });

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: activity, isLoading: activityLoading } = useQuery<ActivityWithCategory>({
    queryKey: ["/api/activities", activityId],
    enabled: !!activityId,
  });

  const { data: favorites = [] } = useQuery<Favorite[]>({
    queryKey: ["/api/favorites"],
  });

  const { data: wishlistData } = useQuery<{ activities: any[], packages: any[] }>({
    queryKey: ["/api/wishlist"],
    enabled: isAuthenticated,
  });
  
  const wishlist = wishlistData?.activities || [];

  const { data: reviews = [], isLoading: reviewsLoading } = useQuery<ReviewWithUser[]>({
    queryKey: [`/api/activities/${activityId}/reviews`],
    enabled: !!activityId,
  });

  const { data: ratingData } = useQuery<{ averageRating: number | null; count: number }>({
    queryKey: [`/api/activities/${activityId}/rating`],
    enabled: !!activityId,
  });

  const isFavorited = favorites.some(f => f.activityId === activityId);
  const isInWishlist = wishlist.some(w => w.activityId === activityId);
  const userReview = reviews?.find(r => r.userId === user?.id);

  const toggleFavoriteMutation = useMutation({
    mutationFn: async () => {
      if (isFavorited) {
        const favorite = favorites.find(f => f.activityId === activityId);
        if (favorite) {
          await apiRequest("DELETE", `/api/favorites/${favorite.id}`);
        }
      } else {
        await apiRequest("POST", "/api/favorites", { activityId });
      }
    },
    onMutate: async () => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["/api/favorites"] });
      
      // Snapshot the previous value
      const previousFavorites = queryClient.getQueryData(["/api/favorites"]);
      
      // Optimistically update the cache
      if (isFavorited) {
        // Remove from favorites
        queryClient.setQueryData(
          ["/api/favorites"],
          (old: any = []) => old.filter((f: any) => f.activityId !== activityId)
        );
      } else {
        // Add to favorites (use temporary ID)
        queryClient.setQueryData(
          ["/api/favorites"],
          (old: any = []) => [...old, { id: `temp-${Date.now()}`, activityId, userId: user?.id || '', createdAt: null }]
        );
      }
      
      return { previousFavorites };
    },
    onError: (error: Error, _variables, context: any) => {
      // Rollback on error
      if (context?.previousFavorites) {
        queryClient.setQueryData(["/api/favorites"], context.previousFavorites);
      }
      
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update favorites. Please try again.",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/favorites"] });
    },
  });

  const toggleWishlistMutation = useMutation({
    mutationFn: async () => {
      if (isInWishlist) {
        const wishlistItem = wishlist.find(w => w.activityId === activityId);
        if (wishlistItem) {
          await apiRequest("DELETE", `/api/wishlist/${wishlistItem.id}`);
        }
      } else {
        await apiRequest("POST", "/api/wishlist", { activityId });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wishlist"] });
      toast({
        title: isInWishlist ? "Removed from wishlist" : "Added to wishlist",
        description: isInWishlist 
          ? "Activity removed from your wishlist" 
          : "Activity added to your shareable wishlist",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update wishlist. Please try again.",
        variant: "destructive",
      });
    },
  });

  const submitReviewMutation = useMutation({
    mutationFn: async () => {
      const recaptchaToken = await executeRecaptcha('submit_review');
      await apiRequest("POST", "/api/reviews", {
        activityId,
        rating,
        comment: comment.trim() || null,
        recaptchaToken,
      });
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: [`/api/activities/${activityId}/reviews`] });
      await queryClient.refetchQueries({ queryKey: [`/api/activities/${activityId}/rating`] });
      setComment("");
      setRating(5);
      toast({ title: "Success", description: "Review submitted successfully" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to submit review. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteReviewMutation = useMutation({
    mutationFn: async (reviewId: string) => {
      await apiRequest("DELETE", `/api/reviews/${reviewId}`);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: [`/api/activities/${activityId}/reviews`] });
      await queryClient.refetchQueries({ queryKey: [`/api/activities/${activityId}/rating`] });
      toast({ title: "Success", description: "Review deleted successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: "Failed to delete review. Please try again.",
        variant: "destructive",
      });
    },
  });

  if (activityLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Skeleton className="w-full h-64 md:h-96" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-10 w-3/4 mb-4" />
          <Skeleton className="h-6 w-1/2 mb-8" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!activity) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="font-serif text-2xl font-semibold mb-4">Activity not found</h2>
          <Button onClick={() => setLocation("/")} data-testid="button-back-home">
            Go Back Home
          </Button>
        </div>
      </div>
    );
  }

  const activitySchema = {
    "@context": "https://schema.org",
    "@type": "TouristAttraction",
    "name": activity.title,
    "description": activity.description,
    "address": {
      "@type": "PostalAddress",
      "addressLocality": activity.location,
    },
    ...(ratingData?.averageRating && {
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": ratingData.averageRating,
        "reviewCount": ratingData.count,
      },
    }),
    ...(activity.imageUrl && {
      "image": activity.imageUrl,
    }),
  };

  return (
    <div className="min-h-screen bg-background">
      <SEO 
        title={`${activity.title} - ${activity.category.name} Date Idea`}
        description={activity.description}
        image={activity.imageUrls?.[0] || activity.imageUrl || undefined}
        schema={activitySchema}
      />
      {/* Hero Image */}
      <div className="relative h-64 md:h-96 overflow-hidden bg-muted">
        {(() => {
          const images = activity.imageUrls && activity.imageUrls.length > 0 
            ? activity.imageUrls 
            : activity.imageUrl 
              ? [activity.imageUrl] 
              : [];
          
          const currentImage = images.length > 0 ? images[currentImageIndex] : null;
          
          return currentImage && !imageError ? (
            <img
              src={currentImage}
              alt={`${activity.title} - Image ${currentImageIndex + 1}`}
              className="w-full h-full object-cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-accent/10">
              <Heart className="w-24 h-24 text-muted-foreground/30" />
            </div>
          );
        })()}

        {/* Google Attribution for current image */}
        {activity.imageAttributions && activity.imageAttributions[currentImageIndex] && (
          <div className="absolute bottom-2 right-2 bg-background/90 backdrop-blur-sm px-3 py-2 rounded text-xs max-w-xs z-10">
            <span 
              className="text-muted-foreground line-clamp-1" 
              dangerouslySetInnerHTML={{ __html: activity.imageAttributions[currentImageIndex] }} 
            />
          </div>
        )}
        
        {/* Overlay with buttons */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-transparent">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setLocation("/")}
                className="bg-background/80 backdrop-blur-sm hover:bg-background/90"
                data-testid="button-back"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => toggleWishlistMutation.mutate()}
                  disabled={toggleWishlistMutation.isPending}
                  className={`bg-background/80 backdrop-blur-sm hover:bg-background/90 ${
                    isInWishlist ? 'text-primary' : ''
                  }`}
                  data-testid="button-wishlist-detail"
                >
                  <ListPlus className={`w-4 h-4 ${isInWishlist ? 'fill-current' : ''}`} />
                </Button>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => toggleFavoriteMutation.mutate()}
                  disabled={toggleFavoriteMutation.isPending}
                  className={`bg-background/80 backdrop-blur-sm hover:bg-background/90 ${
                    isFavorited ? 'text-primary' : ''
                  }`}
                  data-testid="button-favorite-detail"
                >
                  <Heart className={`w-4 h-4 ${isFavorited ? 'fill-current' : ''}`} />
                </Button>
              </div>
            </div>
          </div>
        </div>
        
        {/* Image navigation for multiple images */}
        {(() => {
          const images = activity.imageUrls && activity.imageUrls.length > 0 
            ? activity.imageUrls 
            : activity.imageUrl 
              ? [activity.imageUrl] 
              : [];
          
          if (images.length > 1) {
            return (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-background/80 backdrop-blur-sm px-3 py-2 rounded-full">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentImageIndex(prev => prev === 0 ? images.length - 1 : prev - 1)}
                  className="h-6 px-2"
                  data-testid="button-prev-image"
                >
                  ←
                </Button>
                <span className="text-xs font-medium">
                  {currentImageIndex + 1} / {images.length}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentImageIndex(prev => prev === images.length - 1 ? 0 : prev + 1)}
                  className="h-6 px-2"
                  data-testid="button-next-image"
                >
                  →
                </Button>
              </div>
            );
          }
          return null;
        })()}
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-4">
          <Badge variant="secondary" data-testid="badge-category-detail">
            {activity.category.name}
          </Badge>
        </div>

        <h1 className="font-serif text-3xl md:text-4xl font-semibold mb-4" data-testid="text-title-detail">
          {activity.title}
        </h1>

        <div className="flex items-center gap-2 text-muted-foreground mb-4">
          <MapPin className="w-4 h-4" />
          <span data-testid="text-location-detail">{activity.location}</span>
        </div>

        <div className="mb-8">
          <ShareButtons
            title={activity.title}
            description={activity.description}
          />
        </div>

        <div className="prose prose-lg max-w-none mb-12">
          <p className="text-foreground leading-relaxed" data-testid="text-description-detail">
            {activity.description}
          </p>
        </div>

        {/* Purchase Section for Paid Activities */}
        {activity.isPaid && activity.price && (
          <Card className="mb-12 bg-primary/5 border-primary/20">
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-lg mb-2">Purchase this Experience</h3>
                  <p className="text-muted-foreground text-sm">
                    Get instant access to this exclusive activity
                  </p>
                  <div className="mt-3">
                    <span className="text-3xl font-bold text-primary" data-testid="text-activity-price">
                      ${(activity.price / 100).toFixed(2)}
                    </span>
                  </div>
                </div>
                <Button 
                  size="lg"
                  className="w-full sm:w-auto"
                  data-testid="button-purchase-activity"
                  onClick={() => {
                    toast({
                      title: "Coming Soon",
                      description: "Activity purchases will be available soon! For now, enjoy browsing our collection.",
                    });
                  }}
                >
                  Purchase Now
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Ratings & Reviews Section */}
        <div className="border-t pt-8">
          <div className="flex items-center gap-4 mb-8">
            <h2 className="font-serif text-2xl font-semibold">Reviews</h2>
            {ratingData?.averageRating && (
              <div className="flex items-center gap-2" data-testid="display-average-rating">
                <div className="flex">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-5 h-5 ${
                        i < Math.round(ratingData.averageRating!)
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-muted-foreground'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-muted-foreground">
                  {ratingData.averageRating.toFixed(1)} ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
                </span>
              </div>
            )}
          </div>

          {/* Add Review Form (only if user hasn't reviewed yet) */}
          {!userReview && (
            <Card className="mb-8">
              <CardHeader>
                <h3 className="font-semibold">Share Your Experience</h3>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Rating</label>
                    <div className="flex gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setRating(i + 1)}
                          className="p-0 hover-elevate active-elevate-2 rounded"
                          data-testid={`button-star-${i + 1}`}
                        >
                          <Star
                            className={`w-8 h-8 ${
                              i < rating
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'text-muted-foreground'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">Comment (Optional)</label>
                    <Textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Share your thoughts about this activity..."
                      className="min-h-24"
                      data-testid="input-review-comment"
                    />
                  </div>
                  <Button
                    onClick={() => submitReviewMutation.mutate()}
                    disabled={submitReviewMutation.isPending}
                    data-testid="button-submit-review"
                  >
                    Submit Review
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Reviews List */}
          {reviewsLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-32 w-full" />
              ))}
            </div>
          ) : reviews.length > 0 ? (
            <div className="space-y-4">
              {reviews.map((review) => (
                <Card key={review.id} data-testid={`review-${review.id}`}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <Avatar>
                        <AvatarImage src={review.user.profileImageUrl || undefined} />
                        <AvatarFallback>
                          {review.user.firstName?.[0]}{review.user.lastName?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <p className="font-semibold">
                              {review.user.firstName} {review.user.lastName}
                            </p>
                            <div className="flex items-center gap-2">
                              <div className="flex">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`w-4 h-4 ${
                                      i < review.rating
                                        ? 'fill-yellow-400 text-yellow-400'
                                        : 'text-muted-foreground'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="text-sm text-muted-foreground">
                                {review.createdAt && formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
                              </span>
                            </div>
                          </div>
                          {review.userId === user?.id && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteReviewMutation.mutate(review.id)}
                              disabled={deleteReviewMutation.isPending}
                              data-testid="button-delete-review"
                            >
                              Delete
                            </Button>
                          )}
                        </div>
                        {review.comment && (
                          <p className="text-foreground/90 mt-2">{review.comment}</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              No reviews yet. Be the first to share your experience!
            </p>
          )}
        </div>
      </div>
      
      <SocialFooter />
    </div>
  );
}
