import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Heart, MapPin, Clock, DollarSign, Sun, MessageCircle, ShoppingCart, Gift, Sparkles, Instagram } from "lucide-react";
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { TipModal } from "@/components/tip-modal";
import confetti from "canvas-confetti";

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
    isPaid: boolean;
    price: number | null;
    priceFormatted: string | null;
    businessEntityId: string | null;
    category: {
      name: string;
      icon: string;
    };
  }>;
}

export default function Collection() {
  const { token } = useParams();
  const { toast } = useToast();
  const [purchaseActivityId, setPurchaseActivityId] = useState<string | null>(null);
  const [purchaseEmail, setPurchaseEmail] = useState("");
  const [showTipModal, setShowTipModal] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);

  const { data: collection, isLoading } = useQuery<CollectionData>({
    queryKey: [`/api/collections/share/${token}`],
    enabled: !!token,
  });

  // Check localStorage for previously revealed state
  useEffect(() => {
    if (token && typeof window !== 'undefined') {
      const revealedKey = `collection_revealed_${token}`;
      const wasRevealed = localStorage.getItem(revealedKey);
      if (wasRevealed === 'true') {
        setIsRevealed(true);
      }
    }
  }, [token]);

  const handleReveal = () => {
    // Trigger confetti celebration
    const duration = 3000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    function randomInRange(min: number, max: number) {
      return Math.random() * (max - min) + min;
    }

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
      });
    }, 250);

    // Reveal the collection
    setIsRevealed(true);
    if (token && typeof window !== 'undefined') {
      const revealedKey = `collection_revealed_${token}`;
      localStorage.setItem(revealedKey, 'true');
    }
  };

  const purchaseMutation = useMutation({
    mutationFn: async ({ activityId, email }: { activityId: string; email: string }) => {
      const response = await apiRequest('POST', `/api/activities/${activityId}/checkout`, {
        email: email.trim(),
        shareToken: token,
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create checkout session');
      }
      return await response.json();
    },
    onSuccess: (data) => {
      if (data?.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        toast({
          title: "Checkout failed",
          description: "No checkout URL received. Please try again.",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Checkout failed",
        description: error?.message || "Failed to start checkout. Please try again.",
        variant: "destructive",
      });
    },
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

  // Show reveal overlay if not yet revealed
  if (!isRevealed) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4" data-testid="overlay-reveal">
        <Card className="max-w-2xl w-full border-primary/20 bg-gradient-to-br from-primary/5 to-accent/10">
          <CardContent className="py-16 px-8 text-center">
            <div className="mb-6 flex justify-center">
              <div className="relative">
                <Gift className="w-24 h-24 text-primary" />
                <Sparkles className="w-8 h-8 text-primary absolute -top-2 -right-2 animate-pulse" />
              </div>
            </div>
            
            <h1 className="text-4xl md:text-5xl font-serif font-semibold text-primary mb-4">
              You've Received a Special Gift!
            </h1>
            
            <p className="text-xl text-muted-foreground mb-3">
              Someone has curated a collection of date night ideas just for you
            </p>
            
            {collection.name && (
              <div className="mb-8 p-4 bg-background/50 rounded-lg border border-primary/20">
                <p className="text-lg font-medium text-foreground">
                  "{collection.name}"
                </p>
              </div>
            )}
            
            <div className="space-y-3">
              <Button
                size="lg"
                onClick={handleReveal}
                className="w-full sm:w-auto text-lg px-8 py-6"
                data-testid="button-reveal-gift"
              >
                <Gift className="w-5 h-5 mr-2" />
                Reveal Your Gift
              </Button>
              
              <p className="text-sm text-muted-foreground">
                Click to see your curated date night experiences
              </p>
            </div>
          </CardContent>
        </Card>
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
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">{activity.title}</h3>
                        {activity.isPaid && (
                          <Badge variant="outline" className="mt-1 border-primary text-primary">
                            Requires Purchase
                          </Badge>
                        )}
                      </div>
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
                    {activity.isPaid && activity.priceFormatted && (
                      <div className="mt-4">
                        <Button
                          onClick={() => setPurchaseActivityId(activity.id)}
                          className="w-full"
                          data-testid={`button-purchase-${activity.id}`}
                        >
                          <ShoppingCart className="w-4 h-4 mr-2" />
                          Purchase {activity.priceFormatted}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Card className="bg-accent/50 border-accent">
            <CardContent className="py-6">
              <Heart className="w-10 h-10 text-primary mx-auto mb-3" />
              <h3 className="text-lg font-semibold mb-2">Enjoying these date ideas?</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Support Lovebirds with a tip to help us keep creating amazing experiences!
              </p>
              <Button 
                onClick={() => setShowTipModal(true)} 
                variant="default"
                data-testid="button-leave-tip"
              >
                <Heart className="w-4 h-4 mr-2" />
                Leave a Tip
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="mt-6 text-center">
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

        <div className="mt-6 text-center">
          <Card className="border-primary/20">
            <CardContent className="py-8">
              <Instagram className="w-12 h-12 text-primary mx-auto mb-3" />
              <h3 className="text-xl font-semibold mb-2">Share Your Date Night Memories!</h3>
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

        <Dialog open={!!purchaseActivityId} onOpenChange={(open) => !open && setPurchaseActivityId(null)}>
          <DialogContent data-testid="dialog-purchase-activity">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-primary" />
                Purchase Activity
              </DialogTitle>
              <DialogDescription>
                Enter your email to complete the purchase
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label htmlFor="purchase-email">Your Email</Label>
                <Input
                  id="purchase-email"
                  type="email"
                  placeholder="you@example.com"
                  value={purchaseEmail}
                  onChange={(e) => setPurchaseEmail(e.target.value)}
                  data-testid="input-purchase-email"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  We'll send your redemption code to this email
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setPurchaseActivityId(null);
                  setPurchaseEmail("");
                }}
                data-testid="button-cancel-purchase"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (purchaseActivityId && purchaseEmail.trim()) {
                    // Basic email validation
                    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                    if (!emailRegex.test(purchaseEmail.trim())) {
                      toast({
                        title: "Invalid email",
                        description: "Please enter a valid email address",
                        variant: "destructive",
                      });
                      return;
                    }
                    purchaseMutation.mutate({ activityId: purchaseActivityId, email: purchaseEmail });
                  }
                }}
                disabled={!purchaseEmail.trim() || purchaseMutation.isPending}
                data-testid="button-confirm-purchase"
              >
                {purchaseMutation.isPending ? "Processing..." : "Continue to Checkout"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {collection && (
          <TipModal
            open={showTipModal}
            onOpenChange={setShowTipModal}
            collectionId={collection.id}
            collectionName={collection.name}
            onComplete={() => {
              toast({
                title: "Thank you!",
                description: "Your support helps us create amazing date experiences.",
              });
            }}
          />
        )}
      </div>
    </div>
  );
}
