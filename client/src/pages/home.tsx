import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Search, Heart as HeartIcon, Package as PackageIcon, Lightbulb, User, Sparkles, Trophy, Menu, LogOut, Shield, ShoppingCart, Star, MapPin, Bookmark, Building2, Crown, Gift, Route, Loader2 } from "lucide-react";
import logoUrl from "@assets/generated_images/Lovebirds_heart_logo_transparent_3f490442.png";
import { CategoryPills } from "@/components/category-pills";
import { ActivityCard } from "@/components/activity-card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useGeolocation } from "@/hooks/useGeolocation";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocation } from "wouter";
import type { Category, ActivityWithCategory, Favorite, Package, PackageFavorite } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SocialFooter } from "@/components/social-footer";
import { SEO } from "@/components/SEO";
import { DailyQuote } from "@/components/daily-quote";
import { CreateCollectionDialog } from "@/components/create-collection-dialog";
import { Checkbox } from "@/components/ui/checkbox";

type ActivityWithDistance = ActivityWithCategory & { distance?: number | null };

const ITEMS_PER_PAGE = 24;

export default function Home() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [priceRange, setPriceRange] = useState<string>("");
  const [timeOfDay, setTimeOfDay] = useState<string>("");
  const [duration, setDuration] = useState<string>("");
  const [customLocation, setCustomLocation] = useState<string>("");
  const [debouncedLocation, setDebouncedLocation] = useState<string>("");
  const [radius, setRadius] = useState<string>("");
  const [selectedActivityIds, setSelectedActivityIds] = useState<string[]>([]);
  const [activityOffset, setActivityOffset] = useState(0);
  const [accumulatedActivities, setAccumulatedActivities] = useState<ActivityWithDistance[]>([]);

  // Get user's geolocation
  const { latitude, longitude, error: geoError, loading: geoLoading } = useGeolocation({ enableHighAccuracy: false });
  
  // Show toast when GPS permission is denied
  useEffect(() => {
    if (geoError && !customLocation) {
      toast({
        title: "Location Access Needed",
        description: geoError + " You can still search by entering a location manually.",
        variant: "destructive",
      });
    }
  }, [geoError, customLocation, toast]);

  // Debounce location input to avoid hitting geocoding API on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedLocation(customLocation);
    }, 800);

    return () => clearTimeout(timer);
  }, [customLocation]);

  // Fetch categories
  const { data: categories = [], isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });


  // Reset offset and accumulated activities when filters change
  useEffect(() => {
    setActivityOffset(0);
    setAccumulatedActivities([]);
  }, [selectedCategoryId, searchQuery, priceRange, timeOfDay, duration, debouncedLocation, radius]);

  // Build query params object for pagination and filtering
  const queryParamsObj: Record<string, string | number> = {
    offset: activityOffset,
    limit: ITEMS_PER_PAGE,
  };
  if (selectedCategoryId && selectedCategoryId !== "packages") queryParamsObj.categoryId = selectedCategoryId;
  if (searchQuery) queryParamsObj.search = searchQuery;
  if (priceRange && priceRange !== "all") queryParamsObj.priceRange = priceRange;
  if (timeOfDay && timeOfDay !== "all") queryParamsObj.timeOfDay = timeOfDay;
  if (duration && duration !== "all") queryParamsObj.duration = duration;
  if (debouncedLocation) {
    queryParamsObj.location = debouncedLocation;
  } else if (latitude !== null && longitude !== null) {
    queryParamsObj.userLat = latitude;
    queryParamsObj.userLon = longitude;
  }
  if (radius && radius !== "all") queryParamsObj.radius = radius;
  
  const { data: activitiesResponse, isLoading: activitiesLoading, isFetching: activitiesFetching } = useQuery<{activities: ActivityWithDistance[], total: number}>({
    queryKey: ["/api/activities", queryParamsObj],
    enabled: selectedCategoryId !== "packages",
  });
  
  const totalActivities = activitiesResponse?.total || 0;
  
  // Accumulate activities when new data arrives (with deduplication)
  useEffect(() => {
    if (activitiesResponse?.activities) {
      if (activityOffset === 0) {
        // First page - replace accumulated activities
        setAccumulatedActivities(activitiesResponse.activities);
      } else {
        // Subsequent pages - append new activities, avoiding duplicates
        setAccumulatedActivities(prev => {
          const existingIds = new Set(prev.map(a => a.id));
          const newActivities = activitiesResponse.activities.filter(a => !existingIds.has(a.id));
          return [...prev, ...newActivities];
        });
      }
    }
  }, [activitiesResponse, activityOffset]);
  
  const activities = accumulatedActivities;

  // Fetch user favorites (in parallel with activities, not blocking)
  const { data: favorites = [] } = useQuery<Favorite[]>({
    queryKey: ["/api/favorites"],
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  const favoriteActivityIds = new Set(favorites.map(f => f.activityId));

  // Fetch packages only when viewing packages (lazy load)
  const { data: packages = [], isLoading: packagesLoading } = useQuery<Package[]>({
    queryKey: ['/api/packages'],
    enabled: selectedCategoryId === "packages",
  });

  // Fetch package favorites only when viewing packages (lazy load)
  const { data: packageFavorites = [] } = useQuery<PackageFavorite[]>({
    queryKey: ["/api/package-favorites"],
    enabled: selectedCategoryId === "packages",
  });

  const favoritePackageIds = new Set(packageFavorites.map(f => f.packageId));

  const isPackagesView = selectedCategoryId === "packages";

  // Toggle favorite mutation with optimistic updates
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
    onMutate: async (activityId: string) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["/api/favorites"] });
      
      // Snapshot the previous value
      const previousFavorites = queryClient.getQueryData<Favorite[]>(["/api/favorites"]);
      
      // Optimistically update the cache
      const isFavorited = favoriteActivityIds.has(activityId);
      if (isFavorited) {
        // Remove from favorites
        queryClient.setQueryData<Favorite[]>(
          ["/api/favorites"],
          (old = []) => old.filter(f => f.activityId !== activityId)
        );
      } else {
        // Add to favorites (use temporary ID)
        queryClient.setQueryData<Favorite[]>(
          ["/api/favorites"],
          (old = []) => [...old, { id: `temp-${Date.now()}`, activityId, userId: user?.id || '', createdAt: null }]
        );
      }
      
      return { previousFavorites };
    },
    onError: (error: Error, _activityId, context) => {
      // Rollback on error
      if (context?.previousFavorites) {
        queryClient.setQueryData(["/api/favorites"], context.previousFavorites);
      }
      
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "Please sign in to save favorites",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Could not update favorites",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/favorites"] });
    },
  });

  const handleFavoriteToggle = (activityId: string) => {
    toggleFavoriteMutation.mutate(activityId);
  };

  // Toggle package favorite mutation with optimistic updates
  const togglePackageFavoriteMutation = useMutation({
    mutationFn: async (packageId: string) => {
      const isFavorited = favoritePackageIds.has(packageId);
      if (isFavorited) {
        const favorite = packageFavorites.find(f => f.packageId === packageId);
        if (favorite) {
          await apiRequest("DELETE", `/api/package-favorites/${favorite.id}`);
        }
      } else {
        await apiRequest("POST", "/api/package-favorites", { packageId });
      }
    },
    onMutate: async (packageId: string) => {
      await queryClient.cancelQueries({ queryKey: ["/api/package-favorites"] });
      
      const previousPackageFavorites = queryClient.getQueryData<PackageFavorite[]>(["/api/package-favorites"]);
      
      const isFavorited = favoritePackageIds.has(packageId);
      if (isFavorited) {
        queryClient.setQueryData<PackageFavorite[]>(
          ["/api/package-favorites"],
          (old = []) => old.filter(f => f.packageId !== packageId)
        );
      } else {
        queryClient.setQueryData<PackageFavorite[]>(
          ["/api/package-favorites"],
          (old = []) => [...old, { id: `temp-${Date.now()}`, packageId, userId: user?.id || '', createdAt: null }]
        );
      }
      
      return { previousPackageFavorites };
    },
    onError: (error: Error, _packageId, context) => {
      if (context?.previousPackageFavorites) {
        queryClient.setQueryData(["/api/package-favorites"], context.previousPackageFavorites);
      }
      
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "Please sign in to save favorites",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Could not update package favorites",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/package-favorites"] });
    },
  });

  const handlePackageFavoriteToggle = (packageId: string) => {
    togglePackageFavoriteMutation.mutate(packageId);
  };

  const handleCardClick = (activityId: string) => {
    setLocation(`/activity/${activityId}`);
  };

  const categoryName = selectedCategoryId 
    ? categories.find(c => c.id === selectedCategoryId)?.name 
    : null;
  
  const pageTitle = categoryName 
    ? `${categoryName} Date Ideas` 
    : "Browse Date Night Ideas";
  
  const pageDescription = categoryName
    ? `Discover amazing ${categoryName.toLowerCase()} date night activities and experiences near you. Find the perfect date spot today.`
    : `Browse curated date night ideas sorted by distance. Find romantic dinners, adventurous activities, and unique experiences near you.`;

  return (
    <div className="min-h-screen bg-background">
      <SEO 
        title={pageTitle}
        description={pageDescription}
      />
      {/* Header */}
      <header className="border-b border-border bg-background sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16">
            <div className="flex items-center gap-2">
              <img src={logoUrl} alt="Lovebirds" className="w-10 h-10 sm:w-12 sm:h-12" />
              <span className="font-serif text-lg sm:text-xl font-semibold">Lovebirds</span>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                onClick={() => setLocation("/gifts")}
                variant="default"
                size="sm"
                className="bg-gradient-to-r from-primary via-purple to-teal hover:opacity-90 transition-opacity"
                data-testid="button-nav-gifts"
              >
                <Gift className="w-4 h-4 mr-2" />
                <span className="hidden sm:inline">Gift Shop</span>
                <span className="sm:hidden">Gifts</span>
              </Button>
              
              <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" data-testid="button-nav-menu">
                  <Menu className="w-5 h-5" />
                  <span className="ml-2 hidden sm:inline">Menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {/* Hidden features - backend intact */}
                {/* <DropdownMenuItem onClick={() => setLocation("/premium")} data-testid="menu-item-premium">
                  <Crown className="w-4 h-4 mr-2" />
                  Upgrade to Premium
                </DropdownMenuItem>
                <DropdownMenuSeparator /> */}
                <DropdownMenuItem onClick={() => setLocation("/purchases")} data-testid="menu-item-purchases">
                  <ShoppingCart className="w-4 h-4 mr-2" />
                  My Purchases
                </DropdownMenuItem>
                {/* Hidden features - backend intact */}
                {/* <DropdownMenuItem onClick={() => setLocation("/rewards")} data-testid="menu-item-rewards">
                  <Trophy className="w-4 h-4 mr-2" />
                  Rewards
                </DropdownMenuItem> */}
                <DropdownMenuItem onClick={() => setLocation("/favorites")} data-testid="menu-item-favorites">
                  <HeartIcon className="w-4 h-4 mr-2" />
                  Favorites
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLocation("/profile")} data-testid="menu-item-wishlist">
                  <Bookmark className="w-4 h-4 mr-2" />
                  Wishlist
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLocation("/my-collections")} data-testid="menu-item-collections">
                  <HeartIcon className="w-4 h-4 mr-2" />
                  My Collections
                </DropdownMenuItem>
                {/* <DropdownMenuItem onClick={() => setLocation("/itineraries")} data-testid="menu-item-itineraries">
                  <Route className="w-4 h-4 mr-2" />
                  Itineraries
                </DropdownMenuItem> */}
                {/* <DropdownMenuItem onClick={() => setLocation("/mystery-dates")} data-testid="menu-item-mystery-dates">
                  <Sparkles className="w-4 h-4 mr-2" />
                  Mystery Dates
                </DropdownMenuItem> */}
                <DropdownMenuItem onClick={() => setLocation("/suggest")} data-testid="menu-item-suggest">
                  <Lightbulb className="w-4 h-4 mr-2" />
                  Suggest
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setLocation("/profile")} data-testid="menu-item-profile">
                  <User className="w-4 h-4 mr-2" />
                  Profile
                </DropdownMenuItem>
                {user?.isBusiness && (
                  <DropdownMenuItem onClick={() => setLocation("/partner-dashboard")} data-testid="menu-item-partner-dashboard">
                    <Building2 className="w-4 h-4 mr-2" />
                    Partner Dashboard
                  </DropdownMenuItem>
                )}
                {user?.isAdmin && (
                  <DropdownMenuItem onClick={() => setLocation("/admin")} data-testid="menu-item-admin">
                    <Shield className="w-4 h-4 mr-2" />
                    Admin
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => window.location.href = '/api/logout'} data-testid="menu-item-logout">
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Search Section */}
        <div className="mb-6 sm:mb-8">
          <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl font-semibold mb-4 sm:mb-6 break-words bg-gradient-to-r from-primary via-purple to-teal bg-clip-text text-transparent">
            {"Date Ideas"}
          </h1>
          
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder={"Search activities..."}
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="input-search"
            />
          </div>

          {/* Date Night Quiz CTA */}
          <div className="mb-6 p-4 sm:p-6 rounded-md bg-gradient-to-r from-primary/10 via-purple/10 to-teal/10 border border-primary/20">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-center sm:text-left">
                <div className="flex items-center gap-2 justify-center sm:justify-start mb-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  <h2 className="font-serif text-xl font-semibold">Not sure what to do?</h2>
                </div>
                <p className="text-sm text-muted-foreground">
                  Take our quick quiz and get personalized date night recommendations
                </p>
              </div>
              <Button
                onClick={() => setLocation("/quiz")}
                className="flex-shrink-0"
                data-testid="button-take-quiz"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Take the Quiz
              </Button>
            </div>
          </div>

          {/* Daily Relationship Quote */}
          <DailyQuote />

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
              showPackages={true}
            />
          )}

          {/* Filter Dropdowns - Hidden when viewing packages */}
          {!isPackagesView && (
          <div className="space-y-3 mt-4">
            {/* GPS Location Status Badge */}
            {!customLocation && latitude && longitude && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 px-3 py-2 rounded-md">
                <MapPin className="w-3 h-3 text-primary" />
                <span>Using your current location to show nearby activities</span>
              </div>
            )}
            
            {/* Location Controls */}
            <div className="flex flex-wrap gap-2 sm:gap-3 items-center">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder={
                      geoLoading 
                        ? "Getting your location..." 
                        : latitude && longitude && !customLocation
                        ? "Using your location (or type to override)"
                        : "Search location (e.g., Boston, MA)"
                    }
                    className="pl-10"
                    value={customLocation}
                    onChange={(e) => setCustomLocation(e.target.value)}
                    data-testid="input-location"
                    disabled={activitiesLoading && debouncedLocation !== customLocation}
                  />
                </div>
              </div>
              
              <div className="w-full sm:w-40">
                <Select value={radius} onValueChange={setRadius}>
                  <SelectTrigger data-testid="select-filter-radius">
                    <SelectValue placeholder="Radius" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Distances</SelectItem>
                    <SelectItem value="5">Within 5 miles</SelectItem>
                    <SelectItem value="10">Within 10 miles</SelectItem>
                    <SelectItem value="25">Within 25 miles</SelectItem>
                    <SelectItem value="50">Within 50 miles</SelectItem>
                    <SelectItem value="100">Within 100 miles</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Other Filters */}
            <div className="flex flex-wrap gap-2 sm:gap-3">
              <div className="w-full sm:w-40">
                <Select value={priceRange} onValueChange={setPriceRange}>
                  <SelectTrigger data-testid="select-filter-price">
                    <SelectValue placeholder={"Price Range"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{"All Prices"}</SelectItem>
                    <SelectItem value="free">{"Free"}</SelectItem>
                    <SelectItem value="budget">{"Budget"}</SelectItem>
                    <SelectItem value="moderate">{"Moderate"}</SelectItem>
                    <SelectItem value="expensive">{"Expensive"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="w-full sm:w-40">
                <Select value={timeOfDay} onValueChange={setTimeOfDay}>
                  <SelectTrigger data-testid="select-filter-time">
                    <SelectValue placeholder={"Time of Day"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{"All Times"}</SelectItem>
                    <SelectItem value="morning">{"Morning"}</SelectItem>
                    <SelectItem value="afternoon">{"Afternoon"}</SelectItem>
                    <SelectItem value="evening">{"Evening"}</SelectItem>
                    <SelectItem value="night">{"Night"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="w-full sm:w-40">
                <Select value={duration} onValueChange={setDuration}>
                  <SelectTrigger data-testid="select-filter-duration">
                    <SelectValue placeholder={"Duration"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{"All Durations"}</SelectItem>
                    <SelectItem value="quick">{"Quick (< 1 hour)"}</SelectItem>
                    <SelectItem value="half-day">{"Half Day (1-4 hours)"}</SelectItem>
                    <SelectItem value="full-day">{"Full Day (4-8 hours)"}</SelectItem>
                    <SelectItem value="multi-day">{"Multiple Days"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {(priceRange || timeOfDay || duration || customLocation || radius) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setPriceRange("");
                    setTimeOfDay("");
                    setDuration("");
                    setCustomLocation("");
                    setRadius("");
                  }}
                  data-testid="button-clear-filters"
                >
                  {"Clear Filters"}
                </Button>
              )}
            </div>
          </div>
          )}
        </div>

        {/* Packages Grid */}
        {isPackagesView ? (
          packagesLoading ? (
            <div className="overflow-y-auto pr-2" style={{ maxHeight: '1200px' }}>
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
            </div>
          ) : packages.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="max-w-md mx-auto">
                <PackageIcon className="w-16 h-16 mx-auto mb-4 text-primary/40" />
                <h3 className="font-serif text-2xl font-medium mb-3">
                  Exciting Packages Coming Soon!
                </h3>
                <p className="text-muted-foreground mb-6 text-base">
                  We're crafting amazing date night packages for your area. Stay tuned for exclusive experiences!
                </p>
                
                <div className="space-y-3">
                  <Button
                    onClick={() => setLocation("/partners")}
                    variant="default"
                    className="w-full sm:w-auto"
                    data-testid="button-partner-packages"
                  >
                    <Building2 className="w-4 h-4 mr-2" />
                    Own a Business? Create Packages with Us
                  </Button>
                  <p className="text-sm text-muted-foreground">
                    Partner with us to offer curated date experiences
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="overflow-y-auto pr-2" style={{ maxHeight: '1200px' }}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {packages.map((pkg, index) => {
                const getPackageColor = (idx: number) => {
                  const colors = [
                    'from-rose-500/20 to-pink-500/20',
                    'from-purple-500/20 to-indigo-500/20',
                    'from-blue-500/20 to-cyan-500/20',
                    'from-emerald-500/20 to-teal-500/20',
                  ];
                  return colors[idx % colors.length];
                };

                return (
                  <Card 
                    key={pkg.id} 
                    className="flex flex-col overflow-hidden hover-elevate transition-all cursor-pointer" 
                    data-testid={`card-package-${pkg.id}`}
                    onClick={() => setLocation(`/package/${pkg.id}`)}
                  >
                    <div className={`h-2 bg-gradient-to-r ${getPackageColor(index)}`} />
                    
                    <CardHeader>
                      {pkg.imageUrl && (
                        <div className="aspect-video rounded-md overflow-hidden mb-4 relative group">
                          <img
                            src={pkg.imageUrl}
                            alt={pkg.name}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                          />
                          <div className="absolute top-2 right-2">
                            <Badge variant="secondary" className="backdrop-blur-sm bg-background/80">
                              <Star className="w-3 h-3 mr-1 fill-primary text-primary" />
                              Premium
                            </Badge>
                          </div>
                        </div>
                      )}
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="font-serif text-xl flex-1">
                          {pkg.name}
                        </CardTitle>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePackageFavoriteToggle(pkg.id);
                          }}
                          className="flex-shrink-0"
                          data-testid={`button-favorite-package-${pkg.id}`}
                        >
                          <HeartIcon
                            className={`w-6 h-6 transition-all ${
                              favoritePackageIds.has(pkg.id)
                                ? "fill-primary text-primary"
                                : "text-muted-foreground hover:text-primary"
                            }`}
                          />
                        </button>
                      </div>
                      <CardDescription className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                        ${(pkg.price / 100).toFixed(2)}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1">
                      <p className="text-muted-foreground leading-relaxed">
                        {pkg.description}
                      </p>
                      <div className="mt-4 pt-4 border-t">
                        <Badge variant="outline" className="text-xs">
                          <PackageIcon className="w-3 h-3 mr-1" />
                          {pkg.activityIds.length} {pkg.activityIds.length === 1 ? 'Activity' : 'Activities'}
                        </Badge>
                      </div>
                    </CardContent>
                    <CardFooter className="flex gap-2">
                      <Button
                        onClick={(e) => {
                          e.stopPropagation();
                          setLocation(`/package/${pkg.id}`);
                        }}
                        variant="outline"
                        className="flex-1"
                        data-testid={`button-view-package-${pkg.id}`}
                      >
                        View Details
                      </Button>
                      <Button
                        onClick={(e) => {
                          e.stopPropagation();
                          setLocation(`/checkout?packageId=${pkg.id}`);
                        }}
                        className="flex-1"
                        data-testid={`button-buy-package-${pkg.id}`}
                      >
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        Purchase
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
              </div>
            </div>
          )
        ) : (
        activitiesLoading ? (
          <div className="overflow-y-auto pr-2" style={{ maxHeight: '1100px' }}>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="space-y-4">
                <Skeleton className="aspect-[4/3] w-full" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
            </div>
          </div>
        ) : activities.length === 0 ? (
          <div className="text-center py-12 px-4">
            <div className="max-w-md mx-auto">
              <MapPin className="w-16 h-16 mx-auto mb-4 text-primary/40" />
              <h3 className="font-serif text-2xl font-medium mb-3">
                {searchQuery || selectedCategoryId || priceRange || timeOfDay || duration 
                  ? "No activities match your filters"
                  : "We're Coming to Your Area Soon!"}
              </h3>
              <p className="text-muted-foreground mb-6 text-base">
                {searchQuery || selectedCategoryId || priceRange || timeOfDay || duration 
                  ? "Try adjusting your filters or search to see more options"
                  : "We're working hard to bring amazing date experiences to your neighborhood. Great things are on the way!"}
              </p>
              
              <div className="space-y-3">
                {!(searchQuery || selectedCategoryId || priceRange || timeOfDay || duration) && (
                  <>
                    <Button
                      onClick={() => setLocation("/partners")}
                      variant="default"
                      className="w-full sm:w-auto"
                      data-testid="button-become-partner"
                    >
                      <Building2 className="w-4 h-4 mr-2" />
                      Own a Business? Join as a Partner
                    </Button>
                    <p className="text-sm text-muted-foreground">
                      Help us bring incredible date experiences to your community
                    </p>
                  </>
                )}
                {(searchQuery || selectedCategoryId || priceRange || timeOfDay || duration) && (
                  <Button
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategoryId(null);
                      setPriceRange("");
                      setTimeOfDay("");
                      setDuration("");
                    }}
                    variant="outline"
                    data-testid="button-clear-filters"
                  >
                    Clear All Filters
                  </Button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-y-auto pr-2" style={{ maxHeight: '1100px' }}>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
                {activities.map(activity => (
                  <div key={activity.id} className="relative">
                    <div 
                      className="absolute top-12 right-2 z-10 bg-background/90 backdrop-blur-sm rounded-md p-1.5 hover-elevate"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Checkbox
                        checked={selectedActivityIds.includes(activity.id)}
                        onCheckedChange={(checked) => {
                          setSelectedActivityIds(prev => 
                            checked 
                              ? [...prev, activity.id]
                              : prev.filter(id => id !== activity.id)
                          );
                        }}
                        data-testid={`checkbox-select-activity-${activity.id}`}
                      />
                    </div>
                    <ActivityCard
                      activity={activity}
                      isFavorited={favoriteActivityIds.has(activity.id)}
                      onFavoriteToggle={handleFavoriteToggle}
                      onCardClick={handleCardClick}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Load More Button */}
            {activities.length < totalActivities && (
              <div className="flex justify-center mt-8">
                <Button
                  onClick={() => setActivityOffset(prev => prev + ITEMS_PER_PAGE)}
                  variant="outline"
                  size="lg"
                  disabled={activitiesFetching}
                  data-testid="button-load-more"
                  className="min-w-[200px]"
                >
                  {activitiesFetching ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    <>
                      Show More Activities
                      <span className="ml-2 text-muted-foreground">
                        ({activities.length} of {totalActivities})
                      </span>
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* Become a Partner CTA */}
            <Card className="mt-8 bg-gradient-to-br from-primary/5 via-primary/10 to-primary/5 border-primary/20">
              <CardContent className="p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <div className="flex-shrink-0">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-primary/10 flex items-center justify-center">
                      <Building2 className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
                    </div>
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <h3 className="text-xl sm:text-2xl font-bold mb-2">
                      Own a Date Spot or Experience?
                    </h3>
                    <p className="text-muted-foreground mb-4">
                      Join our partner network and connect with couples looking for amazing experiences. 
                      Get featured, increase bookings, and grow your business.
                    </p>
                    <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                      <Badge variant="secondary" className="text-xs">
                        <Star className="w-3 h-3 mr-1" />
                        Featured Listings
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        <Trophy className="w-3 h-3 mr-1" />
                        Increased Visibility
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        <Sparkles className="w-3 h-3 mr-1" />
                        Promo Code System
                      </Badge>
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <Button
                      onClick={() => setLocation("/partners")}
                      size="lg"
                      className="w-full sm:w-auto"
                      data-testid="button-become-partner-cta"
                    >
                      <Building2 className="w-4 h-4 mr-2" />
                      Become a Partner
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        ))
        }
      </main>
      
      {/* Floating Action Button for Creating Collection */}
      {selectedActivityIds.length > 0 && (
        <CreateCollectionDialog
          selectedActivityIds={selectedActivityIds}
          onSuccess={() => setSelectedActivityIds([])}
          trigger={
            <Button
              size="lg"
              className="fixed bottom-24 left-1/2 -translate-x-1/2 sm:bottom-24 z-50 shadow-lg h-14 px-6"
              data-testid="fab-open-collection"
            >
              <HeartIcon className="w-5 h-5 mr-2" />
              Create Gift ({selectedActivityIds.length})
            </Button>
          }
        />
      )}
      
      <SocialFooter />
    </div>
  );
}
