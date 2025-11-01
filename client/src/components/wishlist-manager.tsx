import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Heart, Share2, Trash2, MapPin, Copy, Check } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import type { Activity, Category, Wishlist } from "@shared/schema";

type WishlistWithActivity = Wishlist & {
  activity: Activity & { category: Category };
};

interface WishlistManagerProps {
  showShareButton?: boolean;
}

export function WishlistManager({ showShareButton = true }: WishlistManagerProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const { data: wishlist, isLoading } = useQuery<WishlistWithActivity[]>({
    queryKey: ['/api/wishlist'],
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/wishlist/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/wishlist'] });
      toast({
        title: "Removed",
        description: "Activity removed from wishlist",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove activity",
        variant: "destructive",
      });
    },
  });

  const handleShare = async () => {
    if (!user || !user.wishlistShareToken) return;
    
    const shareUrl = `${window.location.origin}/wishlist/${user.wishlistShareToken}`;
    
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast({
        title: "Link Copied!",
        description: "Your wishlist link has been copied to clipboard",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy link",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <Heart className="w-5 h-5 text-primary" />
          <h2 className="font-serif text-xl font-semibold">My Wishlist</h2>
          <Badge variant="secondary" data-testid="badge-wishlist-count">
            {wishlist?.length || 0}
          </Badge>
        </div>
        {showShareButton && wishlist && wishlist.length > 0 && (
          <Button
            variant="outline"
            onClick={handleShare}
            data-testid="button-share-wishlist"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 mr-2" />
                Copied!
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 mr-2" />
                Share Wishlist
              </>
            )}
          </Button>
        )}
      </div>

      {!wishlist || wishlist.length === 0 ? (
        <Card className="p-8 text-center" data-testid="card-empty-wishlist">
          <Heart className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="font-serif text-lg font-semibold mb-2">Your wishlist is empty</h3>
          <p className="text-muted-foreground">
            Browse activities and add them to your wishlist to share with others
          </p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {wishlist.map((item) => (
            <Card key={item.id} className="p-4 hover-elevate" data-testid={`card-wishlist-item-${item.id}`}>
              <div className="flex gap-4">
                {item.activity.imageUrl && (
                  <img
                    src={item.activity.imageUrl}
                    alt={item.activity.title}
                    className="w-24 h-24 object-cover rounded-md shrink-0"
                    data-testid={`img-activity-${item.activityId}`}
                  />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-lg truncate" data-testid={`text-activity-title-${item.activityId}`}>
                        {item.activity.title}
                      </h3>
                      <Badge variant="secondary" className="mt-1">
                        {item.activity.category.name}
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeMutation.mutate(item.id)}
                      disabled={removeMutation.isPending}
                      data-testid={`button-remove-${item.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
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
                    <div className="mt-2 p-2 bg-muted rounded-md">
                      <p className="text-sm italic" data-testid={`text-notes-${item.id}`}>
                        Note: {item.notes}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
