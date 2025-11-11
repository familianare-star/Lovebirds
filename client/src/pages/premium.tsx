import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Crown, Sparkles, Zap, Heart, Gift } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

export default function Premium() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleUpgrade = async () => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in required",
        description: "Please sign in to subscribe to Premium",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 1500);
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiRequest("POST", "/api/subscription/upgrade");
      const data = await response.json() as { url: string };
      window.location.href = data.url;
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to start checkout. Please try again.",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  const features = [
    { icon: Heart, text: "Unlimited Date Ideas & Recommendations" },
    { icon: Sparkles, text: "AI-Powered Date Planning Assistant" },
    { icon: Zap, text: "Exclusive Premium Features & Collections" },
    { icon: Crown, text: "Priority Access to New Features" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <Badge className="mb-4" data-testid="badge-premium">
            <Crown className="w-3 h-3 mr-1" />
            Premium
          </Badge>
          <h1 className="font-serif text-4xl md:text-5xl font-bold mb-4">
            Elevate Your Date Nights
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Unlock unlimited possibilities for unforgettable experiences with your partner
          </p>
        </div>

        {/* Launch Special Banner */}
        <Card className="max-w-3xl mx-auto mb-8 border-primary/20 bg-gradient-to-r from-primary/5 to-primary/10" data-testid="card-launch-special">
          <CardContent className="py-6">
            <div className="flex items-start gap-4">
              <div className="rounded-full bg-primary/20 p-3 flex-shrink-0">
                <Gift className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                  Launch Special: All Premium Features FREE Until February 2026!
                </h3>
                <p className="text-sm text-muted-foreground mb-3">
                  As a thank you to our early users, enjoy unlimited access to all premium features including AI-powered assistance, exclusive content, and unlimited collections at no cost until February 2026.
                </p>
                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge variant="secondary" className="bg-primary/10">
                    <Sparkles className="w-3 h-3 mr-1" />
                    Early Access
                  </Badge>
                  <Badge variant="secondary" className="bg-primary/10">
                    <Heart className="w-3 h-3 mr-1" />
                    Support Lovebirds
                  </Badge>
                  <Badge variant="secondary" className="bg-primary/10">
                    <Crown className="w-3 h-3 mr-1" />
                    Founder Benefits
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Pricing Card */}
        <Card className="max-w-md mx-auto mb-12">
          <CardHeader className="text-center pb-8">
            <div className="flex justify-center mb-4">
              <Crown className="w-16 h-16 text-primary" />
            </div>
            <CardTitle className="text-3xl font-bold mb-2">Lovebirds Premium</CardTitle>
            <CardDescription className="text-lg">Everything you need for amazing dates</CardDescription>
            
            <div className="mt-6">
              <div className="flex items-baseline justify-center gap-1">
                <span className="text-5xl font-bold" data-testid="text-premium-price">$9.99</span>
                <span className="text-muted-foreground">/month</span>
              </div>
              <p className="text-sm text-muted-foreground mt-2">Cancel anytime</p>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="space-y-3">
              {features.map((feature, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className="rounded-full bg-primary/10 p-1.5 mt-0.5">
                    <feature.icon className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-sm">{feature.text}</span>
                </div>
              ))}
            </div>

            <Button
              onClick={handleUpgrade}
              disabled={isLoading}
              className="w-full h-12 text-lg"
              data-testid="button-subscribe-premium"
            >
              {isLoading ? "Loading..." : "Become an Early Supporter"}
            </Button>

            <p className="text-xs text-center text-muted-foreground">
              Support Lovebirds & lock in guaranteed access • Secure payment via Stripe
            </p>
          </CardContent>
        </Card>

        {/* Additional Benefits */}
        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                AI Date Assistant
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Get personalized recommendations and planning help from our AI-powered assistant
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Zap className="w-5 h-5 text-primary" />
                Unlimited Collections
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Create and share unlimited activity collections with your partner and friends
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
