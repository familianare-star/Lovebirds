import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Package as PackageIcon, ShoppingCart } from "lucide-react";
import type { Package } from "@shared/schema";
import { SocialFooter } from "@/components/social-footer";
import { SEO } from "@/components/SEO";

export default function Packages() {
  const [, setLocation] = useLocation();

  const { data: packages, isLoading } = useQuery<Package[]>({
    queryKey: ['/api/packages'],
  });

  const formatPrice = (priceInCents: number) => {
    return `$${(priceInCents / 100).toFixed(2)}`;
  };

  const handleBuyPackage = (packageId: string) => {
    setLocation(`/checkout?packageId=${packageId}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Premium Date Night Packages"
        description="Get exclusive access to curated date night experiences with our premium packages. Special bundles and deals for unforgettable dates."
      />
      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-foreground mb-2">
            Premium Packages
          </h1>
          <p className="text-muted-foreground">
            Get exclusive access to curated date night experiences with our premium packages
          </p>
        </div>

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
            {packages.map(pkg => (
              <Card key={pkg.id} className="flex flex-col" data-testid={`card-package-${pkg.id}`}>
                <CardHeader>
                  {pkg.imageUrl && (
                    <div className="aspect-video rounded-md overflow-hidden mb-4">
                      <img
                        src={pkg.imageUrl}
                        alt={pkg.name}
                        className="w-full h-full object-cover"
                        data-testid={`img-package-${pkg.id}`}
                      />
                    </div>
                  )}
                  <CardTitle className="font-serif text-xl" data-testid={`text-package-name-${pkg.id}`}>
                    {pkg.name}
                  </CardTitle>
                  <CardDescription className="text-2xl font-semibold text-primary" data-testid={`text-package-price-${pkg.id}`}>
                    {formatPrice(pkg.price)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <p className="text-muted-foreground" data-testid={`text-package-description-${pkg.id}`}>
                    {pkg.description}
                  </p>
                  <div className="mt-4">
                    <p className="text-sm text-muted-foreground">
                      Includes {pkg.activityIds.length} exclusive {pkg.activityIds.length === 1 ? 'activity' : 'activities'}
                    </p>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button
                    onClick={() => handleBuyPackage(pkg.id)}
                    className="w-full"
                    data-testid={`button-buy-package-${pkg.id}`}
                  >
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    Purchase Package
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
