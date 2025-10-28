import { useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, MapPin, Heart } from "lucide-react";
import type { ActivityWithCategory, Favorite } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useState } from "react";

export default function ActivityDetail() {
  const [, params] = useRoute("/activity/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [imageError, setImageError] = useState(false);

  const activityId = params?.id;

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

  const isFavorited = favorites.some(f => f.activityId === activityId);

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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/favorites"] });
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
        description: "Failed to update favorites. Please try again.",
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

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Image */}
      <div className="relative h-64 md:h-96 overflow-hidden bg-muted">
        {activity.imageUrl && !imageError ? (
          <img
            src={activity.imageUrl}
            alt={activity.title}
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-accent/10">
            <Heart className="w-24 h-24 text-muted-foreground/30" />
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

        <div className="flex items-center gap-2 text-muted-foreground mb-8">
          <MapPin className="w-4 h-4" />
          <span data-testid="text-location-detail">{activity.location}</span>
        </div>

        <div className="prose prose-lg max-w-none">
          <p className="text-foreground leading-relaxed" data-testid="text-description-detail">
            {activity.description}
          </p>
        </div>
      </div>
    </div>
  );
}
