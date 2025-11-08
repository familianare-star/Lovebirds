import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Heart, MapPin, Clock, DollarSign, Sun, MessageCircle } from "lucide-react";

interface CollectionData {
  id: string;
  name: string;
  message: string | null;
  activityIds: string[];
  shareToken: string;
  createdAt: Date;
  activities: Array<{
    id: string;
    title: string;
    description: string;
    location: string;
    imageUrl: string | null;
    priceRange: string | null;
    timeOfDay: string | null;
    duration: string | null;
    category: {
      name: string;
      icon: string;
    };
  }>;
}

export default function Collection() {
  const { token } = useParams();

  const { data: collection, isLoading } = useQuery<CollectionData>({
    queryKey: [`/api/collections/share/${token}`],
    enabled: !!token,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="max-w-4xl mx-auto px-4">
          <Skeleton className="h-12 w-3/4 mb-6" />
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="max-w-4xl mx-auto px-4">
          <Card>
            <CardContent className="py-12 text-center">
              <Heart className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-2xl font-semibold mb-2">Collection Not Found</h2>
              <p className="text-muted-foreground">
                This collection link may be invalid or no longer available.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-serif font-semibold text-primary mb-2">
            Date Night Collection
          </h1>
          <p className="text-muted-foreground">A curated collection of date ideas</p>
        </div>

        <Card className="mb-6 border-primary/20">
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <CardTitle className="text-2xl mb-2">{collection.name}</CardTitle>
                {collection.message && (
                  <div className="flex items-start gap-2 mt-3 p-3 bg-primary/10 rounded-md">
                    <MessageCircle className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                    <p className="text-sm italic text-muted-foreground">"{collection.message}"</p>
                  </div>
                )}
              </div>
            </div>
          </CardHeader>
        </Card>

        <div className="space-y-4">
          {collection.activities?.map((activity) => (
            <Card key={activity.id} className="hover-elevate transition-all">
              <CardContent className="p-6">
                <div className="flex gap-4">
                  {activity.imageUrl && (
                    <img
                      src={activity.imageUrl}
                      alt={activity.title}
                      className="w-24 h-24 object-cover rounded-md flex-shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-semibold text-lg">{activity.title}</h3>
                      <Badge variant="secondary" className="flex-shrink-0">
                        {activity.category.icon} {activity.category.name}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
                      {activity.description}
                    </p>
                    <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        <span>{activity.location}</span>
                      </div>
                      {activity.priceRange && (
                        <div className="flex items-center gap-1">
                          <DollarSign className="w-4 h-4" />
                          <span>{activity.priceRange}</span>
                        </div>
                      )}
                      {activity.timeOfDay && (
                        <div className="flex items-center gap-1">
                          <Sun className="w-4 h-4" />
                          <span>{activity.timeOfDay}</span>
                        </div>
                      )}
                      {activity.duration && (
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          <span>{activity.duration}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="py-8">
              <Heart className="w-12 h-12 text-primary mx-auto mb-3" />
              <h3 className="text-xl font-semibold mb-2">Want to create your own collection?</h3>
              <p className="text-muted-foreground mb-4">
                Browse our curated date night activities and create personalized collections to share!
              </p>
              <Button asChild data-testid="button-browse-activities">
                <a href="/">Browse Activities</a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
