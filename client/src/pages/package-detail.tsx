import { useEffect, useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, MapPin, Heart, ListPlus, Package as PackageIcon } from "lucide-react";
import type { Package, Activity, Category, Wishlist, User } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { ShareButtons } from "@/components/share-buttons";
import { SocialFooter } from "@/components/social-footer";
import { SEO } from "@/components/SEO";

type ActivityWithCategory = Activity & { category: Category };

export default function PackageDetail() {
  const [, params] = useRoute("/package/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [imageError, setImageError] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const packageId = params?.id;

  const { data: user } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    enabled: isAuthenticated,
  });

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

  const { data: pkg, isLoading: packageLoading } = useQuery<Package>({
    queryKey: ["/api/packages", packageId],
    enabled: !!packageId,
  });

  const { data: activities = [] } = useQuery<ActivityWithCategory[]>({
    queryKey: ["/api/activities"],
  });

  const { data: wishlistData } = useQuery<{ activities: any[], packages: any[] }>({
    queryKey: ["/api/wishlist"],
    enabled: isAuthenticated,
  });
  
  const packageWishlist = wishlistData?.packages || [];
  const isInWishlist = packageWishlist.some(w => w.packageId === packageId);

  const toggleWishlistMutation = useMutation({
    mutationFn: async () => {
      if (isInWishlist) {
        const wishlistItem = packageWishlist.find(w => w.packageId === packageId);
        if (wishlistItem) {
          await apiRequest("DELETE", `/api/wishlist/${wishlistItem.id}`);
        }
      } else {
        await apiRequest("POST", "/api/wishlist", { packageId });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wishlist"] });
      toast({
        title: isInWishlist ? "Removed" : "Added",
        description: isInWishlist 
          ? "Package removed from wishlist" 
          : "Package added to wishlist",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "Please log in to manage your wishlist",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to update wishlist",
          variant: "destructive",
        });
      }
    },
  });

  if (authLoading || packageLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Skeleton className="h-8 w-24 mb-6" />
        <Skeleton className="h-96 w-full mb-6" />
        <Skeleton className="h-12 w-64 mb-4" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Button
          variant="ghost"
          onClick={() => setLocation("/packages")}
          className="mb-6"
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Packages
        </Button>
        <Card className="p-8 text-center">
          <h2 className="text-xl font-semibold mb-2">Package Not Found</h2>
          <p className="text-muted-foreground">
            The package you're looking for doesn't exist.
          </p>
        </Card>
      </div>
    );
  }

  const packageActivities = activities.filter(a => pkg.activityIds.includes(a.id));
  
  // Get images from package
  const images = pkg.imageUrls && pkg.imageUrls.length > 0 
    ? pkg.imageUrls 
    : (pkg.imageUrl ? [pkg.imageUrl] : []);

  const currentImage = images[currentImageIndex] || "/placeholder-image.jpg";

  const handlePreviousImage = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    setCurrentImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <>
      <SEO
        title={`${pkg.name} - Packages | Lovebirds`}
        description={pkg.description.substring(0, 155)}
        image={currentImage}
      />
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Button
          variant="ghost"
          onClick={() => setLocation("/packages")}
          className="mb-6"
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Packages
        </Button>

        <div className="grid gap-6">
          {/* Image Gallery */}
          {images.length > 0 && (
            <div className="relative w-full aspect-video rounded-md overflow-hidden bg-muted">
              {!imageError ? (
                <img
                  src={currentImage}
                  alt={pkg.name}
                  className="w-full h-full object-cover"
                  onError={() => setImageError(true)}
                  data-testid="img-package"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <PackageIcon className="w-16 h-16 text-muted-foreground" />
                </div>
              )}
              {images.length > 1 && (
                <>
                  <button
                    onClick={handlePreviousImage}
                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-background/80 hover-elevate active-elevate-2 rounded-md p-2"
                    data-testid="button-prev-image"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={handleNextImage}
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-background/80 hover-elevate active-elevate-2 rounded-md p-2"
                    data-testid="button-next-image"
                  >
                    <ArrowLeft className="w-5 h-5 rotate-180" />
                  </button>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                    {images.map((_, index) => (
                      <button
                        key={index}
                        onClick={() => setCurrentImageIndex(index)}
                        className={`w-2 h-2 rounded-md transition-all ${
                          index === currentImageIndex ? "bg-primary w-8" : "bg-white/50"
                        }`}
                        data-testid={`button-image-${index}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Package Info */}
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="space-y-2 flex-1">
                <h1 className="font-serif text-3xl font-bold" data-testid="text-package-name">
                  {pkg.name}
                </h1>
                <div className="flex items-center gap-4 flex-wrap">
                  <Badge variant="secondary" data-testid="badge-price">
                    ${(pkg.price / 100).toFixed(2)}
                  </Badge>
                  <Badge variant="outline" data-testid="badge-activities-count">
                    {packageActivities.length} {packageActivities.length === 1 ? 'Activity' : 'Activities'}
                  </Badge>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={isInWishlist ? "default" : "outline"}
                  onClick={() => toggleWishlistMutation.mutate()}
                  disabled={toggleWishlistMutation.isPending}
                  data-testid="button-wishlist"
                >
                  <ListPlus className="w-4 h-4 mr-2" />
                  {isInWishlist ? "In Wishlist" : "Add to Wishlist"}
                </Button>
              </div>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground whitespace-pre-wrap" data-testid="text-package-description">
                  {pkg.description}
                </p>
              </CardContent>
            </Card>

            {/* Included Activities */}
            <Card>
              <CardHeader>
                <CardTitle>Included Activities</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {packageActivities.length === 0 ? (
                  <p className="text-muted-foreground text-center py-4">
                    No activities found in this package
                  </p>
                ) : (
                  packageActivities.map((activity) => (
                    <Card
                      key={activity.id}
                      className="overflow-hidden hover-elevate cursor-pointer"
                      onClick={() => setLocation(`/activity/${activity.id}`)}
                      data-testid={`card-activity-${activity.id}`}
                    >
                      <div className="flex gap-4 p-4">
                        {activity.imageUrl && (
                          <div className="w-24 h-24 rounded-md overflow-hidden bg-muted flex-shrink-0">
                            <img
                              src={activity.imageUrl}
                              alt={activity.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold mb-1 truncate">
                            {activity.title}
                          </h3>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2 flex-wrap">
                            <Badge variant="outline" className="text-xs">
                              {activity.category.name}
                            </Badge>
                            {activity.location && (
                              <div className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                <span className="truncate">{activity.location}</span>
                              </div>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {activity.description}
                          </p>
                        </div>
                      </div>
                    </Card>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Share Section */}
            <Card>
              <CardHeader>
                <CardTitle>Share This Package</CardTitle>
              </CardHeader>
              <CardContent>
                <ShareButtons
                  url={typeof window !== 'undefined' ? window.location.href : ''}
                  title={pkg.name}
                  description={pkg.description}
                />
              </CardContent>
            </Card>
          </div>
        </div>

        <SocialFooter />
      </div>
    </>
  );
}
