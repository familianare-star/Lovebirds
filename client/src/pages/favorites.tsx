import { useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ActivityCard } from "@/components/activity-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Heart, ArrowLeft } from "lucide-react";
import type { Favorite, ActivityWithCategory } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { SocialFooter } from "@/components/social-footer";
import { SEO } from "@/components/SEO";

export default function Favorites() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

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

  const { data: favorites = [], isLoading: favoritesLoading } = useQuery<Favorite[]>({
    queryKey: ["/api/favorites"],
  });

  const { data: activities = [], isLoading: activitiesLoading } = useQuery<ActivityWithCategory[]>({
    queryKey: ["/api/activities"],
  });

  const favoriteActivityIds = new Set(favorites.map(f => f.activityId));
  const favoriteActivities = activities.filter(activity => favoriteActivityIds.has(activity.id));

  const toggleFavoriteMutation = useMutation({
    mutationFn: async (activityId: string) => {
      const favorite = favorites.find(f => f.activityId === activityId);
      if (favorite) {
        await apiRequest("DELETE", `/api/favorites/${favorite.id}`);
      }
    },
    onMutate: async (activityId: string) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["/api/favorites"] });
      
      // Snapshot the previous value
      const previousFavorites = queryClient.getQueryData(["/api/favorites"]);
      
      // Optimistically remove from favorites
      queryClient.setQueryData(
        ["/api/favorites"],
        (old: any = []) => old.filter((f: any) => f.activityId !== activityId)
      );
      
      return { previousFavorites };
    },
    onError: (error: Error, _activityId, context: any) => {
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

  const isLoading = favoritesLoading || activitiesLoading;

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Your Favorite Date Ideas"
        description="View all your saved favorite date night activities and experiences. Keep track of all the amazing date spots you want to visit."
      />
      {/* Header */}
      <header className="border-b border-border bg-background sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 h-16">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLocation("/")}
              data-testid="button-back"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <span className="font-serif text-xl font-semibold">Your Favorites</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="space-y-4">
                <Skeleton className="aspect-[4/3] w-full" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        ) : favoriteActivities.length === 0 ? (
          <div className="text-center py-16">
            <Heart className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
            <h3 className="font-serif text-xl font-medium mb-2">No favorites yet</h3>
            <p className="text-muted-foreground mb-6">
              Start exploring and save your favorite date ideas
            </p>
            <Button onClick={() => setLocation("/")} data-testid="button-browse">
              Browse Activities
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {favoriteActivities.map(activity => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                isFavorited={true}
                onFavoriteToggle={(activityId) => toggleFavoriteMutation.mutate(activityId)}
                onCardClick={(activityId) => setLocation(`/activity/${activityId}`)}
              />
            ))}
          </div>
        )}
      </main>
      
      <SocialFooter />
    </div>
  );
}
