import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Search, Heart as HeartIcon } from "lucide-react";
import { CategoryPills } from "@/components/category-pills";
import { ActivityCard } from "@/components/activity-card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocation } from "wouter";
import type { Category, ActivityWithCategory, Favorite } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function Home() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  // Fetch categories
  const { data: categories = [], isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  // Fetch activities
  const { data: activities = [], isLoading: activitiesLoading } = useQuery<ActivityWithCategory[]>({
    queryKey: ["/api/activities", selectedCategoryId, searchQuery],
  });

  // Fetch user favorites
  const { data: favorites = [] } = useQuery<Favorite[]>({
    queryKey: ["/api/favorites"],
  });

  const favoriteActivityIds = new Set(favorites.map(f => f.activityId));

  // Toggle favorite mutation
  const toggleFavoriteMutation = useMutation({
    mutationFn: async (activityId: string) => {
      const isFavorited = favoriteActivityIds.has(activityId);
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

  const handleFavoriteToggle = (activityId: string) => {
    toggleFavoriteMutation.mutate(activityId);
  };

  const handleCardClick = (activityId: string) => {
    setLocation(`/activity/${activityId}`);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <HeartIcon className="w-6 h-6 text-primary" />
              <span className="font-serif text-xl font-semibold">Date Night Ideas</span>
            </div>
            
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => setLocation("/favorites")}
                data-testid="button-nav-favorites"
              >
                <HeartIcon className="w-4 h-4 mr-2" />
                Favorites
              </Button>
              
              {user?.isAdmin && (
                <Button
                  variant="ghost"
                  onClick={() => setLocation("/admin")}
                  data-testid="button-nav-admin"
                >
                  Admin
                </Button>
              )}
              
              <Button
                variant="ghost"
                onClick={() => window.location.href = '/api/logout'}
                data-testid="button-logout"
              >
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search Section */}
        <div className="mb-8">
          <h1 className="font-serif text-3xl md:text-4xl font-semibold mb-6">
            Discover Your Next Adventure
          </h1>
          
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search for romantic dinners, outdoor adventures..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="input-search"
            />
          </div>

          {/* Category Pills */}
          {categoriesLoading ? (
            <div className="flex gap-2">
              {[1, 2, 3, 4].map(i => (
                <Skeleton key={i} className="h-8 w-24" />
              ))}
            </div>
          ) : (
            <CategoryPills
              categories={categories}
              selectedCategoryId={selectedCategoryId}
              onCategorySelect={setSelectedCategoryId}
            />
          )}
        </div>

        {/* Activities Grid */}
        {activitiesLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="space-y-4">
                <Skeleton className="aspect-[4/3] w-full" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        ) : activities.length === 0 ? (
          <div className="text-center py-16">
            <HeartIcon className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
            <h3 className="font-serif text-xl font-medium mb-2">No activities found</h3>
            <p className="text-muted-foreground">
              {searchQuery || selectedCategoryId
                ? "Try adjusting your filters or search query"
                : "Check back soon for new date ideas"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activities.map(activity => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                isFavorited={favoriteActivityIds.has(activity.id)}
                onFavoriteToggle={handleFavoriteToggle}
                onCardClick={handleCardClick}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
