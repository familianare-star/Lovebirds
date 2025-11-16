import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Heart, MapPin, Calendar, Check, Clock, DollarSign, Sun, Instagram } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ChecklistData {
  purchase: {
    id: string;
    createdAt: Date;
  };
  package: {
    name: string;
    description: string;
    imageUrl: string | null;
  };
  user: {
    id: string;
    firstName: string;
    lastName: string;
  };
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
    isCompleted: boolean;
  }>;
  completedCount: number;
  totalCount: number;
}

export default function Checklist() {
  const { token } = useParams();
  const { toast } = useToast();

  const { data: checklist, isLoading } = useQuery<ChecklistData>({
    queryKey: ['/api/checklist', token],
    enabled: !!token,
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ purchaseId, activityId }: { purchaseId: string; activityId: string }) => {
      return await apiRequest('POST', '/api/checklist/toggle', { purchaseId, activityId, checklistToken: token });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/checklist', token] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update activity status. Please try again.",
        variant: "destructive",
      });
    },
  });

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getProgressPercentage = () => {
    if (!checklist || checklist.totalCount === 0) return 0;
    return Math.round((checklist.completedCount / checklist.totalCount) * 100);
  };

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

  if (!checklist) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="max-w-4xl mx-auto px-4">
          <Card>
            <CardContent className="py-12 text-center">
              <Heart className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-2xl font-semibold mb-2">Checklist Not Found</h2>
              <p className="text-muted-foreground">
                This checklist link may be invalid or expired.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const progressPercentage = getProgressPercentage();

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-serif font-semibold text-primary mb-2">
            {checklist.user.firstName}'s Date Night Adventures
          </h1>
          <p className="text-muted-foreground">Track your journey together</p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <CardTitle className="text-2xl mb-2">{checklist.package.name}</CardTitle>
                <CardDescription>{checklist.package.description}</CardDescription>
                <div className="flex items-center gap-2 mt-3 text-sm text-muted-foreground">
                  <Calendar className="w-4 h-4" />
                  <span>Purchased {formatDate(checklist.purchase.createdAt)}</span>
                </div>
              </div>
              {checklist.package.imageUrl && (
                <img
                  src={checklist.package.imageUrl}
                  alt={checklist.package.name}
                  className="w-24 h-24 object-cover rounded-md"
                />
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">
                  {checklist.completedCount} of {checklist.totalCount} activities completed
                </span>
                <span className="text-sm font-semibold text-primary">{progressPercentage}%</span>
              </div>
              <div className="w-full bg-secondary rounded-full h-2.5">
                <div
                  className="bg-primary h-2.5 rounded-full transition-all duration-500"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
              {progressPercentage === 100 && (
                <div className="text-center p-4 bg-primary/10 rounded-md">
                  <p className="font-semibold text-primary flex items-center justify-center gap-2">
                    <Check className="w-5 h-5" />
                    Congratulations! You've completed all activities!
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold mb-4">Your Activities</h2>
          {checklist.activities.map((activity) => (
            <Card
              key={activity.id}
              className={`transition-all ${
                activity.isCompleted ? 'bg-muted/50 opacity-80' : ''
              }`}
              data-testid={`card-activity-${activity.id}`}
            >
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="pt-1">
                    <Checkbox
                      checked={activity.isCompleted}
                      onCheckedChange={() => {
                        toggleMutation.mutate({
                          purchaseId: checklist.purchase.id,
                          activityId: activity.id,
                        });
                      }}
                      className="h-6 w-6"
                      data-testid={`checkbox-activity-${activity.id}`}
                    />
                  </div>

                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="flex-1">
                        <h3
                          className={`text-lg font-semibold mb-1 ${
                            activity.isCompleted ? 'line-through text-muted-foreground' : ''
                          }`}
                        >
                          {activity.title}
                        </h3>
                        <Badge variant="secondary" className="mb-2">
                          {activity.category.icon} {activity.category.name}
                        </Badge>
                      </div>
                      {activity.imageUrl && (
                        <img
                          src={activity.imageUrl}
                          alt={activity.title}
                          className="w-20 h-20 object-cover rounded-md flex-shrink-0"
                        />
                      )}
                    </div>

                    <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
                      {activity.description}
                    </p>

                    <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4" />
                        <span>{activity.location}</span>
                      </div>
                      {activity.priceRange && (
                        <div className="flex items-center gap-1.5">
                          <DollarSign className="w-4 h-4" />
                          <span>{activity.priceRange}</span>
                        </div>
                      )}
                      {activity.timeOfDay && (
                        <div className="flex items-center gap-1.5">
                          <Sun className="w-4 h-4" />
                          <span>{activity.timeOfDay}</span>
                        </div>
                      )}
                      {activity.duration && (
                        <div className="flex items-center gap-1.5">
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

        <Card className="mt-8 bg-primary/5">
          <CardContent className="py-8 text-center">
            <Heart className="w-12 h-12 text-primary mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Make Every Moment Count</h3>
            <p className="text-muted-foreground">
              Check off activities as you complete them and create lasting memories together!
            </p>
          </CardContent>
        </Card>

        <Card className="mt-6 border-primary/20">
          <CardContent className="py-8 text-center">
            <Instagram className="w-12 h-12 text-primary mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Share Your Date Night Memories!</h3>
            <p className="text-muted-foreground mb-4 max-w-2xl mx-auto">
              We'd love to see you enjoying your date night adventures! Share your photos on Instagram and tag <strong>@LovebirdsAgency</strong> with <strong>#LovebirdsDateNight</strong> to inspire other couples. Your special moments could be featured on our page!
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              <Badge variant="secondary" className="text-sm">@LovebirdsAgency</Badge>
              <Badge variant="secondary" className="text-sm">#LovebirdsDateNight</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
