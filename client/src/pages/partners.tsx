import { useState } from "react";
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

export default function Partners() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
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

  // Fetch partnership tiers from API
  const { data: partnershipTiers = [], isLoading: tiersLoading } = useQuery<PartnershipTier[]>({
    queryKey: ["/api/partner-tiers"],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isSubmitting) {
      return; // Prevent double submission
    }
    
    console.log("Form submitted with data:", formData);
    setIsSubmitting(true);
    
    try {
      const payload = {
        ...formData,
        selectedTier: selectedTier ? selectedTier.name : undefined,
      };
      
      console.log("Sending payload:", payload);
      
      const response = await apiRequest("POST", "/api/partners", payload);
      
      console.log("Response received:", response);

      setSubmitted(true);
      setSelectedTier(null);
      toast({
        title: "Thank you for your interest!",
        description: "We'll review your submission and get back to you within 2 business days.",
      });
    } catch (error: any) {
      console.error("FULL ERROR OBJECT:", error);
      console.error("Error name:", error?.name);
      console.error("Error message:", error?.message);
      console.error("Error stack:", error?.stack);
      
      // Extract the actual error message
      let errorMessage = "Unknown error occurred";
      
      if (error?.message) {
        errorMessage = error.message;
      } else if (typeof error === 'string') {
        errorMessage = error;
      } else if (error?.toString) {
        errorMessage = error.toString();
      }
      
      toast({
        title: "Submission Failed",
        description: `Error: ${errorMessage}. Please try again or email us at partnership@lovebirds.agency`,
        variant: "destructive",
        duration: 10000, // Show for 10 seconds
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const schema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": "Business Partnership - Lovebirds",
    "description": "Partner with Lovebirds to reach couples actively searching for date night experiences. Drive foot traffic and sales with our featured partnership program.",
    "url": typeof window !== "undefined" ? window.location.href : "",
  };

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Business Partnership Opportunities"
        description="Partner with Lovebirds to reach couples actively searching for date night experiences. Drive foot traffic and sales with our featured partnership program."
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
            <h1 className="font-serif text-4xl md:text-5xl font-semibold mb-6">
              Partner with Lovebirds
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              Connect with couples actively searching for date night experiences in your area. Drive foot traffic, increase sales, and build lasting customer relationships.
            </p>
            <div className="flex gap-4">
              <Button 
                size="lg"
                onClick={() => document.getElementById("partner-form")?.scrollIntoView({ behavior: "smooth" })}
                data-testid="button-get-started"
              >
                Get Started
              </Button>
              <Button 
                size="lg"
                variant="outline"
                onClick={() => window.location.href = "mailto:partners@lovebirds.app"}
                data-testid="button-contact-us"
              >
                Contact Us
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Benefits Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <h2 className="font-serif text-3xl font-semibold mb-4 text-center">Why Partner with Us?</h2>
        <p className="text-lg text-muted-foreground mb-12 text-center max-w-2xl mx-auto">
          Join hundreds of local businesses reaching couples planning their next date night
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="p-6">
            <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center mb-4">
              <Users className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-medium mb-2">Targeted Audience</h3>
            <p className="text-muted-foreground">
              Reach couples actively planning date nights with disposable income
            </p>
          </Card>

          <Card className="p-6">
            <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center mb-4">
              <TrendingUp className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-medium mb-2">Increase Revenue</h3>
            <p className="text-muted-foreground">
              Drive foot traffic during peak and off-peak hours with exclusive deals
            </p>
          </Card>

          <Card className="p-6">
            <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center mb-4">
              <BarChart3 className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-medium mb-2">Track Performance</h3>
            <p className="text-muted-foreground">
              Real-time analytics showing views, clicks, and customer engagement
            </p>
          </Card>

          <Card className="p-6">
            <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center mb-4">
              <Building2 className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-medium mb-2">Easy Management</h3>
            <p className="text-muted-foreground">
              Simple dashboard to update deals, photos, and availability anytime
            </p>
          </Card>
        </div>
      </div>

      {/* Partnership Tiers */}
      <div className="bg-muted/30 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <h2 className="font-serif text-3xl font-semibold mb-12 text-center">Partnership Options</h2>
          
          {tiersLoading ? (
            <div className="text-center py-12 text-muted-foreground">Loading partnership options...</div>
          ) : partnershipTiers.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No partnership tiers available at this time</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {partnershipTiers
                .filter(tier => tier.isActive)
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((tier) => (
                  <Card 
                    key={tier.id}
                    className={`p-8 cursor-pointer hover-elevate active-elevate-2 transition-all ${
                      tier.isFeatured ? 'border-primary' : ''
                    } ${selectedTier?.id === tier.id ? 'ring-2 ring-primary' : ''}`}
                    onClick={() => {
                      setSelectedTier(tier);
                      document.getElementById("partner-form")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    data-testid={`card-tier-${tier.slug}`}
                  >
                    {tier.badgeLabel && (
                      <Badge variant="default" className="text-xs mb-2">
                        {tier.badgeLabel}
                      </Badge>
                    )}
                    <h3 className="font-serif text-2xl font-semibold mb-2">{tier.name}</h3>
                    <div className="text-3xl font-bold mb-2">
                      {tier.priceType === 'flat' && tier.priceAmount && tier.billingPeriod
                        ? `$${(tier.priceAmount / 100).toFixed(0)}/${tier.billingPeriod}`
                        : tier.priceType === 'rev_share'
                        ? 'Revenue Share'
                        : 'Custom'}
                    </div>
                    {tier.headline && (
                      <p className="text-sm text-muted-foreground italic mb-4">{tier.headline}</p>
                    )}
                    <p className="text-muted-foreground mb-6">{tier.description}</p>
                    {tier.features && tier.features.length > 0 && (
                      <ul className="space-y-3 mb-8">
                        {tier.features.map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <Button 
                      className="w-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedTier(tier);
                        document.getElementById("partner-form")?.scrollIntoView({ behavior: "smooth" });
                      }}
                      data-testid={`button-select-tier-${tier.slug}`}
                    >
                      Select {tier.name}
                    </Button>
                  </Card>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Contact Form */}
      {!submitted ? (
        <div id="partner-form" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <h2 className="font-serif text-3xl font-semibold mb-4 text-center">Become a Partner</h2>
          <p className="text-lg text-muted-foreground mb-8 text-center">
            Fill out the form below and we'll be in touch within 2 business days
          </p>

          {selectedTier && (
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
          )}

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
                <Label htmlFor="message">Tell us about your business and partnership goals</Label>
                <Textarea
                  id="message"
                  rows={5}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  data-testid="input-message"
                />
              </div>

              <Button 
                type="submit" 
                size="lg" 
                className="w-full" 
                disabled={isSubmitting}
                data-testid="button-submit"
              >
                {isSubmitting ? "Submitting..." : "Submit Partnership Inquiry"}
              </Button>
            </form>
          </Card>
        </div>
      ) : (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8 text-primary" />
          </div>
          <h2 className="font-serif text-3xl font-semibold mb-4">Thank You!</h2>
          <p className="text-lg text-muted-foreground mb-8">
            We've received your partnership inquiry for <strong>{formData.businessName}</strong>. 
            Our team will review your submission and get back to you within 2 business days.
          </p>
          <Button onClick={() => setLocation("/")} data-testid="button-back-home">
            Back to Home
          </Button>
        </div>
      )}
    </div>
  );
}
