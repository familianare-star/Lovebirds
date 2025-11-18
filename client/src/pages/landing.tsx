import { Button } from "@/components/ui/button";
import { Heart, MapPin, Calendar, Sparkles, ChevronRight, Building2, Star, Trophy } from "lucide-react";
import logoUrl from "@assets/generated_images/Lovebirds_heart_logo_transparent_3f490442.png";
import { SEO } from "@/components/SEO";
import { SocialFooter } from "@/components/social-footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function Landing() {
  
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": "Lovebirds",
    "description": "Discover and save amazing date night ideas around your city. From adventurous activities to romantic dinners, find the perfect experience for your next date.",
    "url": typeof window !== "undefined" ? window.location.origin : "",
    "applicationCategory": "LifestyleApplication",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Lovebirds - Discover Amazing Date Night Ideas"
        description="Discover and save amazing date night ideas around your city. From adventurous activities to romantic dinners, find the perfect experience for your next date."
        schema={schema}
      />
      {/* Navigation */}
      <nav className="relative z-10 border-b border-border bg-background">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16">
            <div className="flex items-center gap-2">
              <img src={logoUrl} alt="Lovebirds" className="w-10 h-10 sm:w-12 sm:h-12" />
              <span className="font-serif text-lg sm:text-xl font-semibold">Lovebirds</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                onClick={() => window.location.href = '/claim-business'}
                variant="outline"
                size="sm"
                data-testid="button-claim-business-header"
                className="hidden sm:flex"
              >
                Claim Your Business
              </Button>
              {import.meta.env.DEV && (
                <Button
                  onClick={() => window.location.href = '/api/dev-login-admin'}
                  variant="default"
                  size="sm"
                  data-testid="button-dev-login-admin"
                  className="bg-orange hover:bg-orange/90"
                >
                  Dev Admin Login
                </Button>
              )}
              <Button
                onClick={() => window.location.href = '/api/login'}
                variant="default"
                data-testid="button-login"
              >
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-purple/5 to-orange/5">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="text-center">
            {/* Big Logo */}
            <div className="flex justify-center mb-6">
              <img src={logoUrl} alt="Lovebirds" className="w-32 h-32 sm:w-40 sm:h-40 md:w-48 md:h-48" />
            </div>
            
            {/* Lovebirds Text */}
            <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-semibold bg-gradient-to-r from-primary via-purple to-orange bg-clip-text text-transparent mb-8">
              Lovebirds
            </h1>
            
            {/* Tagline */}
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground mb-8 leading-relaxed break-words max-w-2xl mx-auto">
              Discover amazing date night ideas in your city
            </p>
            
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-center">
              {import.meta.env.DEV && (
                <Button
                  onClick={() => window.location.href = '/api/dev-login-admin'}
                  size="lg"
                  className="text-base w-full sm:w-auto bg-orange hover:bg-orange/90"
                  data-testid="button-dev-admin-hero"
                >
                  🔧 Dev Admin Login
                </Button>
              )}
              <Button
                onClick={() => window.location.href = '/api/login'}
                size="lg"
                className="text-base w-full sm:w-auto bg-gradient-to-r from-primary to-purple hover:from-primary/90 hover:to-purple/90"
                data-testid="button-get-started"
              >
                Get Started
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="text-center p-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-lg bg-gradient-to-br from-teal/20 to-teal/10 text-teal mb-4">
              <MapPin className="w-8 h-8" />
            </div>
            <h3 className="font-serif text-xl font-medium mb-2">Discover Local Gems</h3>
            <p className="text-muted-foreground">
              Find hidden spots and popular venues perfect for date nights
            </p>
          </div>

          <div className="text-center p-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-lg bg-gradient-to-br from-primary/20 to-primary/10 text-primary mb-4">
              <Heart className="w-8 h-8" />
            </div>
            <h3 className="font-serif text-xl font-medium mb-2">Save Your Favorites</h3>
            <p className="text-muted-foreground">
              Bookmark activities you love and create your perfect date night list
            </p>
          </div>

          <div className="text-center p-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-lg bg-gradient-to-br from-purple/20 to-purple/10 text-purple mb-4">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="font-serif text-xl font-medium mb-2">Curated Experiences</h3>
            <p className="text-muted-foreground">
              Browse hand-picked date ideas organized by category
            </p>
          </div>
        </div>
      </div>

      {/* Partner CTA Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <Card className="bg-gradient-to-br from-primary/5 via-primary/10 to-primary/5 border-primary/20">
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
                  onClick={() => window.location.href = '/partners'}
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
      </div>
      
      <SocialFooter />
    </div>
  );
}
