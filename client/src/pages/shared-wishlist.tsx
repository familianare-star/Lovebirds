import { useQuery } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Heart, MapPin, ArrowLeft, Home, Package as PackageIcon } from "lucide-react";
import type { Activity, Category, Wishlist, Package } from "@shared/schema";

type WishlistWithActivity = Wishlist & {
  activity: Activity & { category: Category };
};

type WishlistWithPackage = Wishlist & {
  package: Package;
};

export default function SharedWishlist() {
  const [, params] = useRoute("/wishlist/:shareToken");
  const [, setLocation] = useLocation();
  const shareToken = params?.shareToken;

  const { data: wishlistData, isLoading, error } = useQuery<{ activities: WishlistWithActivity[], packages: WishlistWithPackage[] }>({
    queryKey: ['/api/wishlist/share', shareToken],
    enabled: !!shareToken,
  });
  
  const activityWishlist = wishlistData?.activities || [];
  const packageWishlist = wishlistData?.packages || [];
  const totalItems = activityWishlist.length + packageWishlist.length;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
            <Skeleton className="h-6 w-48" />
          </div>
        </header>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (error || !shareToken) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="p-8 text-center max-w-md">
          <h2 className="font-serif text-2xl mb-4">Wishlist Not Found</h2>
          <p className="text-muted-foreground mb-6">
            This wishlist doesn't exist or is no longer available.
          </p>
          <Button onClick={() => setLocation("/")} data-testid="button-home">
            <Home className="w-4 h-4 mr-2" />
            Go to Homepage
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setLocation("/")}
                data-testid="button-back-home"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-primary" />
                <span className="font-serif text-xl font-semibold">Shared Wishlist</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="p-6 sm:p-8">
          <div className="flex items-center gap-2 mb-6">
            <Heart className="w-6 h-6 text-primary" />
            <h1 className="font-serif text-2xl font-semibold">Date Night Wishlist</h1>
            <Badge variant="secondary" data-testid="badge-wishlist-count">
              {totalItems} {totalItems === 1 ? 'item' : 'items'}
            </Badge>
          </div>

          {totalItems === 0 ? (
            <div className="text-center py-12" data-testid="card-empty-wishlist">
              <Heart className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h2 className="font-serif text-xl font-semibold mb-2">This wishlist is empty</h2>
              <p className="text-muted-foreground mb-6">
                No activities have been added to this wishlist yet
              </p>
              <Button onClick={() => setLocation("/")} data-testid="button-browse-activities">
                Browse Activities
              </Button>
            </div>
          ) : (
            <Tabs defaultValue="activities" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="activities" data-testid="tab-activities">
                  Activities ({activityWishlist.length})
                </TabsTrigger>
                <TabsTrigger value="packages" data-testid="tab-packages">
                  Packages ({packageWishlist.length})
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="activities" className="space-y-4 mt-4">
                {activityWishlist.length === 0 ? (
                  <Card className="p-8 text-center">
                    <p className="text-muted-foreground">No activities in wishlist</p>
                  </Card>
                ) : (
                  activityWishlist.map((item) => (
                    <Card 
                      key={item.id} 
                      className="p-4 hover-elevate cursor-pointer" 
                      onClick={() => setLocation(`/activity/${item.activityId}`)}
                      data-testid={`card-wishlist-item-${item.id}`}
                    >
                      <div className="flex gap-4">
                        {(item.activity.imageUrl || (item.activity.imageUrls && item.activity.imageUrls.length > 0)) && (
                          <img
                            src={item.activity.imageUrl || item.activity.imageUrls![0]}
                            alt={item.activity.title}
                            className="w-24 h-24 sm:w-32 sm:h-32 object-cover rounded-md shrink-0"
                            data-testid={`img-activity-${item.activityId}`}
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="mb-2">
                            <h3 className="font-semibold text-lg mb-1" data-testid={`text-activity-title-${item.activityId}`}>
                              {item.activity.title}
                            </h3>
                            <Badge variant="secondary">
                              {item.activity.category.name}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                            {item.activity.description}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                            {item.activity.location && (
                              <div className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                <span>{item.activity.location}</span>
                              </div>
                            )}
                            {item.activity.priceRange && (
                              <span>{item.activity.priceRange}</span>
                            )}
                            {item.activity.duration && (
                              <span>{item.activity.duration}</span>
                            )}
                          </div>
                          {item.notes && (
                            <div className="mt-3 p-2 bg-muted rounded-md">
                              <p className="text-sm italic" data-testid={`text-notes-${item.id}`}>
                                Note: {item.notes}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))
                )}
              </TabsContent>
              
              <TabsContent value="packages" className="space-y-4 mt-4">
                {packageWishlist.length === 0 ? (
                  <Card className="p-8 text-center">
                    <p className="text-muted-foreground">No packages in wishlist</p>
                  </Card>
                ) : (
                  packageWishlist.map((item) => (
                    <Card 
                      key={item.id} 
                      className="p-4 hover-elevate" 
                      data-testid={`card-wishlist-package-${item.id}`}
                    >
                      <div className="flex gap-4">
                        {item.package.imageUrl && (
                          <img
                            src={item.package.imageUrl}
                            alt={item.package.name}
                            className="w-24 h-24 sm:w-32 sm:h-32 object-cover rounded-md shrink-0"
                            data-testid={`img-package-${item.packageId}`}
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="mb-2">
                            <h3 className="font-semibold text-lg mb-1" data-testid={`text-package-name-${item.packageId}`}>
                              {item.package.name}
                            </h3>
                            <Badge variant="outline">
                              <PackageIcon className="w-3 h-3 mr-1" />
                              Package
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                            {item.package.description}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                            <span className="font-semibold text-primary">
                              ${(item.package.price / 100).toFixed(2)}
                            </span>
                            <span>{item.package.activityIds.length} Activities</span>
                          </div>
                          {item.notes && (
                            <div className="mt-3 p-2 bg-muted rounded-md">
                              <p className="text-sm italic" data-testid={`text-notes-${item.id}`}>
                                Note: {item.notes}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))
                )}
              </TabsContent>
            </Tabs>
          )}

          <div className="mt-8 pt-6 border-t border-border text-center">
            <p className="text-sm text-muted-foreground mb-4">
              Want to create your own wishlist?
            </p>
            <Button onClick={() => setLocation("/")} variant="outline" data-testid="button-get-started">
              Get Started with Lovebirds
            </Button>
          </div>
        </Card>
      </main>
    </div>
  );
}
