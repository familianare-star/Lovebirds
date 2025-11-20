import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import { Building2, TrendingUp, Users, BarChart3, CheckCircle, ArrowLeft } from "lucide-react";
import logoUrl from "@assets/generated_images/Lovebirds_heart_logo_transparent_3f490442.png";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { PartnershipTier } from "@shared/schema";
import { useRecaptcha } from "@/hooks/useRecaptcha";

export default function Partners() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { executeRecaptcha } = useRecaptcha();
  const [formData, setFormData] = useState({
    businessName: "",
    contactName: "",
    email: "",
    phone: "",
    businessType: "",
    location: "",
    website: "",
    message: "",
  });

  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedTier, setSelectedTier] = useState<PartnershipTier | null>(null);
  const [isRedirectingToCheckout, setIsRedirectingToCheckout] = useState(false);
  const [showBusinessInfoForm, setShowBusinessInfoForm] = useState(false);
  const [onboardingToken, setOnboardingToken] = useState<string | null>(null);

  // Fetch partnership tiers from API
  const { data: partnershipTiers = [], isLoading: tiersLoading } = useQuery<PartnershipTier[]>({
    queryKey: ["/api/partner-tiers"],
  });

  const handleTierSelection = async (tier: PartnershipTier) => {
    setSelectedTier(tier);
    
    // If it's a paid tier (flat pricing with amount), show business info form first
    if (tier.priceType === 'flat' && tier.priceAmount) {
      setShowBusinessInfoForm(true);
      // Scroll to form
      setTimeout(() => {
        document.getElementById("business-info-form")?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } else {
      // For custom/rev_share tiers, scroll to contact form
      document.getElementById("partner-form")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleBusinessInfoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isSubmitting || !selectedTier) {
      return;
    }
    
    setIsSubmitting(true);
    setIsRedirectingToCheckout(true);
    
    try {
      // STEP 1: Create onboarding session
      const startResponse = await apiRequest("POST", "/api/partner/start", {
        tierId: selectedTier.id,
        businessName: formData.businessName,
        contactName: formData.contactName,
        contactEmail: formData.email,
        contactPhone: formData.phone,
        businessType: formData.businessType,
        location: formData.location,
        website: formData.website,
      });
      const { token } = await startResponse.json();
      setOnboardingToken(token);
      
      // STEP 2: Create Stripe checkout session
      const checkoutResponse = await apiRequest("POST", "/api/partner/checkout", { token });
      const { url } = await checkoutResponse.json();
      
      if (url) {
        // Redirect to Stripe checkout
        window.location.href = url;
      } else {
        throw new Error("No checkout URL received");
      }
    } catch (error: any) {
      toast({
        title: "Checkout error",
        description: error?.message || "Failed to start checkout process",
        variant: "destructive",
      });
      setIsRedirectingToCheckout(false);
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isSubmitting) {
      return; // Prevent double submission
    }
    
    // Validate that a tier is selected
    if (!selectedTier) {
      toast({
        title: "Partnership tier required",
        description: "Please select a partnership option before submitting the form",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      await apiRequest("POST", "/api/partner/contact", {
        businessName: formData.businessName,
        contactName: formData.contactName,
        email: formData.email,
        phone: formData.phone,
        businessType: formData.businessType,
        location: formData.location,
        website: formData.website,
        message: formData.message,
        selectedTier: selectedTier.name,
      });

      setSubmitted(true);
      setSelectedTier(null);
      toast({
        title: "Thank you!",
        description: "Contact request submitted successfully",
      });
    } catch (error: any) {
      const errorMessage = error?.message || "Unknown error occurred";
      
      toast({
        title: "Submission failed",
        description: `Could not submit partnership inquiry: ${errorMessage}`,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const schema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": "Exclusive Partnership Opportunities - Lovebirds",
    "description": "Join an exclusive network of premium date-night destinations. Limited launch partnerships available for qualified businesses. Early bird rates ending soon.",
    "url": typeof window !== "undefined" ? window.location.href : "",
  };

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Exclusive Partnership Opportunities - Apply Now"
        description="Join an exclusive network of premium date-night destinations. Limited launch partnerships available for qualified businesses. Early bird rates ending soon."
        schema={schema}
      />

      {/* Header */}
      <header className="border-b border-border bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setLocation("/")}
                data-testid="button-back-home"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div className="flex items-center gap-2">
                <img src={logoUrl} alt="Lovebirds" className="w-10 h-10" />
                <span className="font-serif text-xl font-semibold">Lovebirds</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="bg-gradient-to-br from-primary/5 via-background to-accent/5 border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="max-w-3xl">
            <Badge variant="default" className="mb-4">Limited Launch Opportunity</Badge>
            <h1 className="font-serif text-4xl md:text-5xl font-semibold mb-6">
              {"Join an Exclusive Network of Premium Date Night Destinations"}
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              {"We're selectively partnering with exceptional venues and experiences to build the premier platform for couples. Applications are currently being reviewed on a case-by-case basis."}
            </p>
            <div className="flex gap-4">
              <Button 
                size="lg"
                onClick={() => document.getElementById("partnership-tiers")?.scrollIntoView({ behavior: "smooth" })}
                data-testid="button-get-started"
              >
                {"Apply Now"}
              </Button>
              <Button 
                size="lg"
                variant="outline"
                onClick={() => window.location.href = "mailto:connect@lovebirds.agency"}
                data-testid="button-contact-us"
              >
                {"Contact Us"}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Benefits Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <h2 className="font-serif text-3xl font-semibold mb-4 text-center">{"The Lovebirds Advantage"}</h2>
        <p className="text-lg text-muted-foreground mb-12 text-center max-w-2xl mx-auto">
          {"Connect with high-intent couples actively planning and booking premium date experiences"}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="p-6">
            <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center mb-4">
              <Users className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-medium mb-2">{"Premium Clientele"}</h3>
            <p className="text-muted-foreground">
              {"Access couples actively planning special occasions with strong purchasing intent"}
            </p>
          </Card>

          <Card className="p-6">
            <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center mb-4">
              <TrendingUp className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-medium mb-2">{"Proven Performance"}</h3>
            <p className="text-muted-foreground">
              {"Drive measurable revenue growth with optimized placement and high-converting traffic"}
            </p>
          </Card>

          <Card className="p-6">
            <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center mb-4">
              <BarChart3 className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-medium mb-2">{"Data-Driven Insights"}</h3>
            <p className="text-muted-foreground">
              {"Comprehensive analytics dashboard tracking conversion metrics and ROI in real-time"}
            </p>
          </Card>

          <Card className="p-6">
            <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center mb-4">
              <Building2 className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-medium mb-2">{"Seamless Management"}</h3>
            <p className="text-muted-foreground">
              {"Professional-grade dashboard with intuitive controls for optimizing your presence"}
            </p>
          </Card>
        </div>
      </div>

      {/* Partnership Tiers */}
      <div id="partnership-tiers" className="bg-muted/30 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <h2 className="font-serif text-3xl font-semibold mb-4 text-center">{"Partnership Programs"}</h2>
          <p className="text-muted-foreground text-center mb-2">{"Exceptional opportunities for qualified businesses"}</p>
          <div className="flex justify-center mb-8">
            <Badge variant="default" className="text-sm">Early Bird Special - Save 50% During Launch Phase</Badge>
          </div>
          
          {tiersLoading ? (
            <div className="text-center py-12 text-muted-foreground">{"Loading partnership options..."}</div>
          ) : partnershipTiers.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">{"No partnership tiers available at this time"}</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 justify-items-center">
              {partnershipTiers
                .filter(tier => tier.isActive)
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((tier) => (
                  <Card 
                    key={tier.id}
                    className={`p-4 sm:p-6 md:p-8 cursor-pointer hover-elevate active-elevate-2 transition-all ${
                      tier.isFeatured ? 'border-primary' : ''
                    } ${selectedTier?.id === tier.id ? 'ring-2 ring-primary' : ''}`}
                    onClick={() => handleTierSelection(tier)}
                    data-testid={`card-tier-${tier.slug}`}
                  >
                    {tier.badgeLabel && (
                      <Badge variant="default" className="text-xs mb-2">
                        {tier.badgeLabel}
                      </Badge>
                    )}
                    <h3 className="font-serif text-xl sm:text-2xl font-semibold mb-2">{tier.name}</h3>
                    <div className="mb-2">
                      {tier.priceType === 'flat' && tier.priceAmount && tier.billingPeriod ? (
                        <div className="flex flex-col">
                          <div className="text-sm text-muted-foreground line-through">
                            ${((tier.priceAmount * 2) / 100).toFixed(0)}/{tier.billingPeriod}
                          </div>
                          <div className="text-2xl sm:text-3xl font-bold text-primary">
                            ${(tier.priceAmount / 100).toFixed(0)}/{tier.billingPeriod}
                          </div>
                          <div className="text-xs text-muted-foreground">Early Bird - 50% off</div>
                        </div>
                      ) : tier.priceType === 'rev_share' ? (
                        <div className="text-2xl sm:text-3xl font-bold">Performance-Based</div>
                      ) : (
                        <div className="text-2xl sm:text-3xl font-bold">By Application</div>
                      )}
                    </div>
                    {tier.headline && (
                      <p className="text-xs sm:text-sm text-muted-foreground italic mb-3 sm:mb-4">{tier.headline}</p>
                    )}
                    <p className="text-sm sm:text-base text-muted-foreground mb-4 sm:mb-6">{tier.description}</p>
                    {tier.features && tier.features.length > 0 && (
                      <ul className="space-y-2 sm:space-y-3 mb-6 sm:mb-8">
                        {tier.features.map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-primary mt-0.5 flex-shrink-0" />
                            <span className="text-sm sm:text-base">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <Button 
                      className="w-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTierSelection(tier);
                      }}
                      disabled={isRedirectingToCheckout}
                      data-testid={`button-select-tier-${tier.slug}`}
                    >
                      {isRedirectingToCheckout && selectedTier?.id === tier.id 
                        ? "Redirecting to checkout..." 
                        : tier.priceType === 'flat' && tier.priceAmount 
                          ? `Secure Early Bird Rate`
                          : `Submit Application`}
                    </Button>
                  </Card>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Business Info Form - Shown for paid tier selection */}
      {showBusinessInfoForm && selectedTier && selectedTier.priceType === 'flat' && (
        <div id="business-info-form" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="text-center mb-8">
            <h2 className="font-serif text-3xl font-semibold mb-4">Business Information</h2>
            <p className="text-lg text-muted-foreground">
              Tell us about your business to continue with {selectedTier.name} 
            </p>
          </div>

          <Card className="p-8">
            <form onSubmit={handleBusinessInfoSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="businessName">Business Name *</Label>
                  <Input
                    id="businessName"
                    required
                    value={formData.businessName}
                    onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                    data-testid="input-business-name"
                  />
                </div>
                <div>
                  <Label htmlFor="contactName">Contact Name *</Label>
                  <Input
                    id="contactName"
                    required
                    value={formData.contactName}
                    onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                    data-testid="input-contact-name"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    data-testid="input-email"
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    data-testid="input-phone"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="businessType">Business Type *</Label>
                  <Input
                    id="businessType"
                    required
                    placeholder="e.g., Restaurant, Activity Center"
                    value={formData.businessType}
                    onChange={(e) => setFormData({ ...formData, businessType: e.target.value })}
                    data-testid="input-business-type"
                  />
                </div>
                <div>
                  <Label htmlFor="location">Location *</Label>
                  <Input
                    id="location"
                    required
                    placeholder="City, State"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    data-testid="input-location"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  type="url"
                  placeholder="https://yourwebsite.com"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  data-testid="input-website"
                />
              </div>

              <div className="flex gap-4">
                <Button 
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowBusinessInfoForm(false);
                    setSelectedTier(null);
                  }}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button 
                  type="submit" 
                  className="flex-1" 
                  disabled={isSubmitting || isRedirectingToCheckout}
                  data-testid="button-continue-to-payment"
                >
                  {isRedirectingToCheckout ? "Redirecting..." : "Continue to Payment"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Success Message - Only shown after submission */}
      {submitted && (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8 text-primary" />
          </div>
          <h2 className="font-serif text-3xl font-semibold mb-4">Application Received</h2>
          <p className="text-lg text-muted-foreground mb-4">
            Thank you for your interest in partnering with Lovebirds. We've received your application for <strong>{formData.businessName}</strong>.
          </p>
          <p className="text-sm text-muted-foreground mb-8">
            Our partnership team is reviewing applications on a rolling basis. If your business is selected, you'll hear from us within 48 hours to discuss next steps and finalize terms.
          </p>
          <Button onClick={() => setLocation("/")} data-testid="button-back-home">
            Back to Home
          </Button>
        </div>
      )}

      {/* Contact Form - Only shown for custom/rev_share tiers */}
      {!submitted && selectedTier && selectedTier.priceType !== 'flat' && (
        <div id="partner-form" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <h2 className="font-serif text-3xl font-semibold mb-4 text-center">Apply for Performance Partnership</h2>
          <p className="text-lg text-muted-foreground mb-2 text-center">
            Due to the exclusive nature of this program, we carefully review each application to ensure mutual success.
          </p>
          <p className="text-sm text-muted-foreground mb-8 text-center">
            Selected applicants will be contacted within 48 hours to discuss terms and onboarding.
          </p>

          {selectedTier ? (
            <Card className="p-4 mb-6 bg-primary/5 border-primary">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-primary" />
                  <span className="font-medium">Selected: {selectedTier.name}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedTier(null)}
                  data-testid="button-clear-tier"
                >
                  Change
                </Button>
              </div>
            </Card>
          ) : null}

          <Card className="p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="businessName">Business Name *</Label>
                  <Input
                    id="businessName"
                    required
                    value={formData.businessName}
                    onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                    data-testid="input-business-name"
                  />
                </div>
                <div>
                  <Label htmlFor="contactName">Contact Name *</Label>
                  <Input
                    id="contactName"
                    required
                    value={formData.contactName}
                    onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                    data-testid="input-contact-name"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    data-testid="input-email"
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    data-testid="input-phone"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="businessType">Business Type *</Label>
                  <Input
                    id="businessType"
                    required
                    placeholder="e.g., Restaurant, Activity Center, Entertainment"
                    value={formData.businessType}
                    onChange={(e) => setFormData({ ...formData, businessType: e.target.value })}
                    data-testid="input-business-type"
                  />
                </div>
                <div>
                  <Label htmlFor="location">Location *</Label>
                  <Input
                    id="location"
                    required
                    placeholder="City, State"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    data-testid="input-location"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  type="text"
                  placeholder="yourwebsite.com or www.yourwebsite.com"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  data-testid="input-website"
                />
              </div>

              <div>
                <Label htmlFor="message">Why is your business a great fit for Lovebirds? *</Label>
                <Textarea
                  id="message"
                  rows={5}
                  required
                  placeholder="Tell us about your business, target audience, and why you're interested in a performance-based partnership..."
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  data-testid="input-message"
                />
              </div>

              <Button 
                type="submit" 
                size="lg" 
                className="w-full" 
                disabled={isSubmitting || !selectedTier}
                data-testid="button-submit"
              >
                {isSubmitting ? "Submitting Application..." : !selectedTier ? "Select a Partnership Option First" : "Submit Application"}
              </Button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
