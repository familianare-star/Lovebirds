import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Package as PackageIcon, ShoppingCart, Heart, Star, Sparkles } from "lucide-react";
import type { Package, Wishlist } from "@shared/schema";
import { SocialFooter } from "@/components/social-footer";
import { SEO } from "@/components/SEO";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

export default function Packages() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();

  const { data: packages, isLoading } = useQuery<Package[]>({
    queryKey: ['/api/packages'],
  });

  const { data: wishlistData } = useQuery<{ activities: any[], packages: Array<Wishlist & { package: Package }> }>({
    queryKey: ['/api/wishlist'],
    enabled: isAuthenticated,
  });

  const formatPrice = (priceInCents: number) => {
    return `$${(priceInCents / 100).toFixed(2)}`;
  };

  const handleBuyPackage = (packageId: string) => {
    setLocation(`/checkout?packageId=${packageId}`);
  };

  const getPackageColor = (index: number) => {
    const colors = [
      'from-rose-500/20 to-pink-500/20',
      'from-purple-500/20 to-indigo-500/20',
      'from-blue-500/20 to-cyan-500/20',
      'from-emerald-500/20 to-teal-500/20',
      'from-amber-500/20 to-orange-500/20',
      'from-red-500/20 to-rose-500/20',
      'from-violet-500/20 to-purple-500/20',
      'from-fuchsia-500/20 to-pink-500/20',
    ];
    return colors[index % colors.length];
  };

  const getBadgeVariant = (index: number) => {
    const variants = ['default', 'secondary', 'outline'] as const;
    return variants[index % variants.length];
  };

  const toggleWishlistMutation = useMutation({
    mutationFn: async (packageId: string) => {
      const packageWishlist = wishlistData?.packages || [];
      const isInWishlist = packageWishlist.some(w => w.packageId === packageId);
      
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
      queryClient.invalidateQueries({ queryKey: ['/api/wishlist'] });
      toast({
        title: "Success",
        description: "Wishlist updated",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update wishlist",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Premium Date Night Packages"
        description="Get exclusive access to curated date night experiences with our premium packages. Special bundles and deals for unforgettable dates."
      />
      
      {/* Colorful Header Section */}
      <div className="bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 border-b">
        <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-3">
              <Sparkles className="w-6 h-6 text-primary" />
              <Badge variant="secondary" className="text-sm">
                Premium Experiences
              </Badge>
              <Sparkles className="w-6 h-6 text-primary" />
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-foreground mb-3">
              Premium Packages
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Curated date night experiences designed to create unforgettable memories
            </p>
          </div>
        </main>
      </div>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Packages Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-48 w-full mb-4" />
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-20 w-full" />
                </CardContent>
                <CardFooter>
                  <Skeleton className="h-10 w-full" />
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : !packages || packages.length === 0 ? (
          <div className="text-center py-16">
            <PackageIcon className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
            <h3 className="font-serif text-xl font-medium mb-2">No packages available</h3>
            <p className="text-muted-foreground">
              Check back soon for exciting date night packages
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {packages.map((pkg, index) => (
              <Card 
                key={pkg.id} 
                className="flex flex-col overflow-hidden hover-elevate transition-all cursor-pointer" 
                onClick={() => setLocation(`/package/${pkg.id}`)}
                data-testid={`card-package-${pkg.id}`}
              >
                {/* Colorful top accent */}
                <div className={`h-2 bg-gradient-to-r ${getPackageColor(index)}`} />
                
                <CardHeader>
                  {pkg.imageUrl && (
                    <div className="aspect-video rounded-md overflow-hidden mb-4 relative group">
                      <img
                        src={pkg.imageUrl}
                        alt={pkg.name}
                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                        data-testid={`img-package-${pkg.id}`}
                      />
                      <div className="absolute top-2 right-2">
                        <Badge variant={getBadgeVariant(index)} className="backdrop-blur-sm bg-background/80">
                          <Star className="w-3 h-3 mr-1 fill-primary text-primary" />
                          Premium
                        </Badge>
                      </div>
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="font-serif text-xl flex-1" data-testid={`text-package-name-${pkg.id}`}>
                      {pkg.name}
                    </CardTitle>
                    {isAuthenticated && (
                      <Heart 
                        className={`w-5 h-5 cursor-pointer transition-colors ${
                          wishlistData?.packages.some(w => w.packageId === pkg.id)
                            ? 'text-primary fill-primary' 
                            : 'text-muted-foreground hover:text-primary'
                        }`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWishlistMutation.mutate(pkg.id);
                        }}
                        data-testid={`button-wishlist-package-${pkg.id}`}
                      />
                    )}
                  </div>
                  <CardDescription className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent" data-testid={`text-package-price-${pkg.id}`}>
                    {formatPrice(pkg.price)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <p className="text-muted-foreground leading-relaxed" data-testid={`text-package-description-${pkg.id}`}>
                    {pkg.description}
                  </p>
                  <div className="mt-4 pt-4 border-t">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        <PackageIcon className="w-3 h-3 mr-1" />
                        {pkg.activityIds.length} {pkg.activityIds.length === 1 ? 'Activity' : 'Activities'}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex gap-2">
                  <Button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleBuyPackage(pkg.id);
                    }}
                    className="flex-1"
                    data-testid={`button-buy-package-${pkg.id}`}
                  >
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    Purchase
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </main>
      
      <SocialFooter />
    </div>
  );
}
