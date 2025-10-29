import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { SEO } from "@/components/SEO";
import { Building2, TrendingUp, Users, BarChart3, CheckCircle, ArrowLeft } from "lucide-react";
import logoUrl from "@assets/generated_images/Lovebirds_heart_logo_transparent_3f490442.png";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const response = await fetch('/api/partners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error('Failed to submit partnership inquiry');
      }

      setSubmitted(true);
      toast({
        title: "Thank you for your interest!",
        description: "We'll review your submission and get back to you within 2 business days.",
      });
    } catch (error) {
      console.error("Error submitting partner inquiry:", error);
      toast({
        title: "Error",
        description: "Failed to submit your inquiry. Please try again or email us directly.",
        variant: "destructive",
      });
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
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="p-8">
              <h3 className="font-serif text-2xl font-semibold mb-2">Featured Partner</h3>
              <div className="text-3xl font-bold mb-4">Custom</div>
              <p className="text-muted-foreground mb-6">
                Premium placement with top visibility and exclusive features
              </p>
              <ul className="space-y-3 mb-8">
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>Priority listing in search results</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>Up to 7 photos and detailed description</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>Analytics dashboard</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>Featured badge on your listing</span>
                </li>
              </ul>
            </Card>

            <Card className="p-8 border-primary">
              <div className="text-xs font-semibold text-primary mb-2">MOST POPULAR</div>
              <h3 className="font-serif text-2xl font-semibold mb-2">Standard Partner</h3>
              <div className="text-3xl font-bold mb-4">Free Trial</div>
              <p className="text-muted-foreground mb-6">
                Great for getting started with basic exposure
              </p>
              <ul className="space-y-3 mb-8">
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>Standard listing placement</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>Up to 3 photos</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>Basic analytics</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>90-day free trial</span>
                </li>
              </ul>
            </Card>

            <Card className="p-8">
              <h3 className="font-serif text-2xl font-semibold mb-2">Deal Partner</h3>
              <div className="text-3xl font-bold mb-4">Revenue Share</div>
              <p className="text-muted-foreground mb-6">
                Offer exclusive time-sensitive deals to drive traffic
              </p>
              <ul className="space-y-3 mb-8">
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>Commission on redeemed deals only</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>Perfect for filling slow periods</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>Track redemptions in real-time</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>No upfront costs</span>
                </li>
              </ul>
            </Card>
          </div>
        </div>
      </div>

      {/* Contact Form */}
      {!submitted ? (
        <div id="partner-form" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <h2 className="font-serif text-3xl font-semibold mb-4 text-center">Become a Partner</h2>
          <p className="text-lg text-muted-foreground mb-8 text-center">
            Fill out the form below and we'll be in touch within 2 business days
          </p>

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
                  type="url"
                  placeholder="https://yourwebsite.com"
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

              <Button type="submit" size="lg" className="w-full" data-testid="button-submit">
                Submit Partnership Inquiry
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
