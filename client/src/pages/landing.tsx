import { Button } from "@/components/ui/button";
import { Heart, MapPin, Calendar, Sparkles, ChevronRight } from "lucide-react";
import logoUrl from "@assets/generated_images/Lovebirds_heart_logo_transparent_3f490442.png";
import { SEO } from "@/components/SEO";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useTranslation } from "@/contexts/LanguageContext";

export default function Landing() {
  const { t } = useTranslation();
  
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
              <LanguageSwitcher />
              <Button
                onClick={() => window.location.href = '/api/login'}
                variant="default"
                data-testid="button-login"
              >
                {t.nav.signIn}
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
              {t.landing.subtitle}
            </p>
            
            <Button
              onClick={() => window.location.href = '/api/login'}
              size="lg"
              className="text-base w-full sm:w-auto bg-gradient-to-r from-primary to-purple hover:from-primary/90 hover:to-purple/90"
              data-testid="button-get-started"
            >
              {t.landing.cta}
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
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
            <h3 className="font-serif text-xl font-medium mb-2">{t.landing.feature1Title}</h3>
            <p className="text-muted-foreground">
              {t.landing.feature1Desc}
            </p>
          </div>

          <div className="text-center p-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-lg bg-gradient-to-br from-primary/20 to-primary/10 text-primary mb-4">
              <Heart className="w-8 h-8" />
            </div>
            <h3 className="font-serif text-xl font-medium mb-2">{t.landing.feature2Title}</h3>
            <p className="text-muted-foreground">
              {t.landing.feature2Desc}
            </p>
          </div>

          <div className="text-center p-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-lg bg-gradient-to-br from-purple/20 to-purple/10 text-purple mb-4">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="font-serif text-xl font-medium mb-2">{t.landing.feature3Title}</h3>
            <p className="text-muted-foreground">
              {t.landing.feature3Desc}
            </p>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-gradient-to-r from-primary/10 via-purple/10 to-orange/10 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
          <h2 className="font-serif text-3xl md:text-4xl font-semibold mb-4">
            {t.landing.ctaTitle}
          </h2>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            {t.landing.ctaSubtitle}
          </p>
          <Button
            onClick={() => window.location.href = '/api/login'}
            size="lg"
            className="bg-gradient-to-r from-primary to-purple hover:from-primary/90 hover:to-purple/90"
            data-testid="button-join-now"
          >
            {t.landing.joinNow}
          </Button>
        </div>
      </div>
    </div>
  );
}
