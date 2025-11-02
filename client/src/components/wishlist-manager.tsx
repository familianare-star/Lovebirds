import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Heart, Share2, Trash2, MapPin, Copy, Check, Package as PackageIcon, Mail, MessageSquare } from "lucide-react";
import { SiFacebook, SiX } from "react-icons/si";
import { useAuth } from "@/hooks/useAuth";
import type { Activity, Category, Wishlist, Package } from "@shared/schema";

type WishlistWithActivity = Wishlist & {
  activity: Activity & { category: Category };
};

type WishlistWithPackage = Wishlist & {
  package: Package;
};

interface WishlistManagerProps {
  showShareButton?: boolean;
}

export function WishlistManager({ showShareButton = true }: WishlistManagerProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const { data: wishlistData, isLoading } = useQuery<{ activities: WishlistWithActivity[], packages: WishlistWithPackage[] }>({
    queryKey: ['/api/wishlist'],
  });
  
  const activityWishlist = wishlistData?.activities || [];
  const packageWishlist = wishlistData?.packages || [];
  const totalItems = activityWishlist.length + packageWishlist.length;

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

  const getShareUrl = () => {
    if (!user || !user.wishlistShareToken) return '';
    return `${window.location.origin}/wishlist/${user.wishlistShareToken}`;
  };

  const getShareText = () => {
    const itemCount = totalItems;
    return `Check out my Lovebirds wishlist with ${itemCount} amazing date ${itemCount === 1 ? 'idea' : 'ideas'}!`;
  };

  const handleCopyLink = async () => {
    const shareUrl = getShareUrl();
    if (!shareUrl) return;
    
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

  const handleNativeShare = async () => {
    const shareUrl = getShareUrl();
    const shareText = getShareText();
    
    if (!shareUrl) return;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My Lovebirds Wishlist',
          text: shareText,
          url: shareUrl,
        });
        toast({
          title: "Shared!",
          description: "Thanks for sharing your wishlist",
        });
      } catch (error) {
        // User cancelled or share failed
        if ((error as Error).name !== 'AbortError') {
          handleCopyLink();
        }
      }
    } else {
      handleCopyLink();
    }
  };

  const handleShareFacebook = () => {
    const shareUrl = getShareUrl();
    if (!shareUrl) return;
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, '_blank');
  };

  const handleShareTwitter = () => {
    const shareUrl = getShareUrl();
    const shareText = getShareText();
    if (!shareUrl) return;
    window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`, '_blank');
  };

  const handleShareEmail = () => {
    const shareUrl = getShareUrl();
    const shareText = getShareText();
    if (!shareUrl) return;
    window.location.href = `mailto:?subject=${encodeURIComponent('Check out my Lovebirds wishlist!')}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`;
  };

  const handleShareSMS = () => {
    const shareUrl = getShareUrl();
    const shareText = getShareText();
    if (!shareUrl) return;
    window.location.href = `sms:?&body=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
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
            {totalItems}
          </Badge>
        </div>
        {showShareButton && totalItems > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                data-testid="button-share-wishlist"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share Wishlist
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onClick={handleNativeShare} data-testid="menu-item-share-native">
                <Share2 className="w-4 h-4 mr-2" />
                Share...
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleShareFacebook} data-testid="menu-item-share-facebook">
                <SiFacebook className="w-4 h-4 mr-2" />
                Share on Facebook
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleShareTwitter} data-testid="menu-item-share-twitter">
                <SiX className="w-4 h-4 mr-2" />
                Share on X (Twitter)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleShareEmail} data-testid="menu-item-share-email">
                <Mail className="w-4 h-4 mr-2" />
                Share via Email
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleShareSMS} data-testid="menu-item-share-sms">
                <MessageSquare className="w-4 h-4 mr-2" />
                Share via Text
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleCopyLink} data-testid="menu-item-copy-link">
                {copied ? (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-2" />
                    Copy Link
                  </>
                )}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {totalItems === 0 ? (
        <Card className="p-8 text-center" data-testid="card-empty-wishlist">
          <Heart className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="font-serif text-lg font-semibold mb-2">Your wishlist is empty</h3>
          <p className="text-muted-foreground">
            Browse activities and packages to add them to your wishlist
          </p>
        </Card>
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
                <Card key={item.id} className="p-4 hover-elevate" data-testid={`card-wishlist-item-${item.id}`}>
                  <div className="flex gap-4">
                    {(item.activity.imageUrl || (item.activity.imageUrls && item.activity.imageUrls.length > 0)) && (
                      <img
                        src={item.activity.imageUrl || item.activity.imageUrls![0]}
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
                <Card key={item.id} className="p-4 hover-elevate" data-testid={`card-wishlist-package-${item.id}`}>
                  <div className="flex gap-4">
                    {item.package.imageUrl && (
                      <img
                        src={item.package.imageUrl}
                        alt={item.package.name}
                        className="w-24 h-24 object-cover rounded-md shrink-0"
                        data-testid={`img-package-${item.packageId}`}
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-lg truncate" data-testid={`text-package-name-${item.packageId}`}>
                            {item.package.name}
                          </h3>
                          <Badge variant="outline" className="mt-1">
                            <PackageIcon className="w-3 h-3 mr-1" />
                            Package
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
                        {item.package.description}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                        <span className="font-semibold text-primary">
                          ${(item.package.price / 100).toFixed(2)}
                        </span>
                        <span>{item.package.activityIds.length} Activities</span>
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
              ))
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
