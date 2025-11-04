import { useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { WishlistManager } from "@/components/wishlist-manager";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { SocialFooter } from "@/components/social-footer";
import { SEO } from "@/components/SEO";

export default function Wishlist() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  return (
    <div className="min-h-screen bg-background">
      <SEO 
        title="My Wishlist - Lovebirds"
        description="Save your favorite date night activities and packages for later"
      />
      
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation("/")}
            className="mb-4"
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          
          <h1 className="text-3xl font-bold mb-2" data-testid="heading-wishlist">
            My Wishlist
          </h1>
          <p className="text-muted-foreground">
            Save your favorite activities and packages for later
          </p>
        </div>
        
        <WishlistManager showShareButton={true} />
      </div>
      
      <SocialFooter />
    </div>
  );
}
