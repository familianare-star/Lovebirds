import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, MapPin, DollarSign, RefreshCw } from "lucide-react";
import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link } from "wouter";

export default function SurpriseDatesPage() {
  const [priceRange, setPriceRange] = useState<string>("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [refreshKey, setRefreshKey] = useState(0);

  const { data: categories = [] } = useQuery<any[]>({
    queryKey: ['/api/categories'],
  });

  const { data: result, isLoading } = useQuery({
    queryKey: ['/api/surprise-dates/suggestions', priceRange, categoryId, refreshKey],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (priceRange) params.set('priceRange', priceRange);
      if (categoryId) params.set('categoryId', categoryId);
      params.set('limit', '5');
      
      const response = await fetch(`/api/surprise-dates/suggestions?${params}`);
      if (!response.ok) throw new Error('Failed to fetch suggestions');
      return response.json();
    },
  });

  const suggestions = result?.suggestions || [];

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  const handleReset = () => {
    setPriceRange("");
    setCategoryId("");
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Sparkles className="w-8 h-8 text-primary" />
          <h1 className="text-4xl font-bold">Surprise Date Ideas</h1>
        </div>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Not sure what to do? Let us surprise you with random date ideas! Customize by budget and category, or keep it completely random.
        </p>
      </div>

      {/* Filters */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Customize Your Surprises</CardTitle>
          <CardDescription>
            Choose your preferences or leave blank for completely random suggestions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Budget</label>
              <Select 
                key={`price-${refreshKey}`} 
                value={priceRange || undefined} 
                onValueChange={(val) => setPriceRange(val || "")}
              >
                <SelectTrigger data-testid="select-price-range">
                  <SelectValue placeholder="Any budget" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="$">$ - Under $25</SelectItem>
                  <SelectItem value="$$">$$ - $25-$50</SelectItem>
                  <SelectItem value="$$$">$$$ - $50-$100</SelectItem>
                  <SelectItem value="$$$$">$$$$ - $100+</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Category</label>
              <Select 
                key={`category-${refreshKey}`} 
                value={categoryId || undefined} 
                onValueChange={(val) => setCategoryId(val || "")}
              >
                <SelectTrigger data-testid="select-category">
                  <SelectValue placeholder="Any category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat: any) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium invisible">Actions</label>
              <div className="flex gap-2">
                <Button 
                  onClick={handleRefresh} 
                  className="flex-1"
                  data-testid="button-refresh-suggestions"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  New Ideas
                </Button>
                <Button 
                  onClick={handleReset} 
                  variant="outline"
                  data-testid="button-reset-filters"
                >
                  Reset
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {isLoading && (
        <div className="text-center py-12">
          <Sparkles className="w-12 h-12 mx-auto mb-4 animate-pulse text-primary" />
          <p className="text-muted-foreground">Finding surprise date ideas for you...</p>
        </div>
      )}

      {/* No Results */}
      {!isLoading && suggestions.length === 0 && (
        <Card className="text-center py-12">
          <CardContent>
            <Sparkles className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl font-semibold mb-2">No activities found</h3>
            <p className="text-muted-foreground mb-4">
              Try adjusting your filters or check back later for new date ideas!
            </p>
            <Button onClick={handleReset} variant="outline">
              Reset Filters
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Suggestions Grid */}
      {!isLoading && suggestions.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold">
              Your Surprise Suggestions ({suggestions.length})
            </h2>
            <Badge variant="secondary" className="gap-1">
              <Sparkles className="w-3 h-3" />
              Free Feature
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {suggestions.map((activity: any) => (
              <Link key={activity.id} href={`/activities/${activity.id}`}>
                <Card 
                  className="hover-elevate active-elevate-2 cursor-pointer h-full transition-all"
                  data-testid={`suggestion-card-${activity.id}`}
                >
                  {/* Activity Image */}
                  {activity.imageUrl && (
                    <div className="relative h-48 overflow-hidden rounded-t-lg">
                      <img
                        src={activity.imageUrl}
                        alt={activity.title}
                        className="w-full h-full object-cover"
                      />
                      {activity.featured && (
                        <Badge 
                          className="absolute top-2 right-2 bg-primary text-primary-foreground"
                        >
                          Featured
                        </Badge>
                      )}
                    </div>
                  )}

                  <CardHeader>
                    <CardTitle className="line-clamp-2">{activity.title}</CardTitle>
                    <CardDescription className="line-clamp-2">
                      {activity.description}
                    </CardDescription>
                  </CardHeader>

                  <CardContent>
                    <div className="space-y-2">
                      {/* Category */}
                      {activity.category && (
                        <Badge variant="outline">
                          {activity.category.name}
                        </Badge>
                      )}

                      {/* Location */}
                      {activity.location && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          <span className="line-clamp-1">{activity.location}</span>
                        </div>
                      )}

                      {/* Price Range */}
                      {activity.priceRange && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <DollarSign className="w-4 h-4" />
                          <span>{activity.priceRange}</span>
                        </div>
                      )}

                      {/* Paid Activity */}
                      {activity.isPaid && activity.price && (
                        <Badge variant="secondary">
                          ${(activity.price / 100).toFixed(2)}
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {/* Refresh Suggestion */}
          <div className="text-center mt-8">
            <Button 
              onClick={handleRefresh} 
              size="lg"
              data-testid="button-get-more-ideas"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Get More Ideas
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
