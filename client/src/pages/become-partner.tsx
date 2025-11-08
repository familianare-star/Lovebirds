import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Check, Star, TrendingUp, Crown, ArrowRight, Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";

type PartnershipTier = {
  id: string;
  name: string;
  slug: string;
  headline: string;
  description: string;
  priceType: string;
  priceAmount: number | null;
  billingPeriod: string | null;
  features: string[];
  badgeLabel: string | null;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
};

export default function BecomePartner() {
  const { toast } = useToast();
  const [contactDialogOpen, setContactDialogOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState<PartnershipTier | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  
  const [contactForm, setContactForm] = useState({
    businessName: "",
    contactName: "",
    email: "",
    phone: "",
    message: "",
  });

  const { data: tiers, isLoading } = useQuery<PartnershipTier[]>({
    queryKey: ['/api/partnership-tiers'],
  });

  const contactMutation = useMutation({
    mutationFn: async (data: typeof contactForm) => {
      return apiRequest('POST', '/api/partner/contact', data);
    },
    onSuccess: () => {
      toast({
        title: "Contact request sent!",
        description: "We'll reach out to you within 24 hours to discuss your partnership.",
      });
      setContactDialogOpen(false);
      setContactForm({
        businessName: "",
        contactName: "",
        email: "",
        phone: "",
        message: "",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send contact request",
        variant: "destructive",
      });
    },
  });

  const handleCheckout = async (tier: PartnershipTier) => {
    if (tier.priceType === 'custom' || tier.priceType === 'rev_share') {
      setSelectedTier(tier);
      setContactDialogOpen(true);
      return;
    }

    try {
      setCheckoutLoading(tier.id);
      const response = await apiRequest('POST', '/api/partner/checkout', {
        tierId: tier.id,
      });
      const { url } = await response.json();
      window.location.href = url;
    } catch (error: any) {
      toast({
        title: "Checkout failed",
        description: error.message || "Unable to start checkout process",
        variant: "destructive",
      });
    } finally {
      setCheckoutLoading(null);
    }
  };

  const formatPrice = (amount: number | null, billingPeriod: string | null) => {
    if (!amount) return "Custom";
    const price = (amount / 100).toFixed(0);
    return `$${price}/${billingPeriod || 'month'}`;
  };

  const getTierIcon = (slug: string) => {
    switch (slug) {
      case 'starter':
        return <Star className="h-8 w-8" />;
      case 'growth-spotlight':
        return <TrendingUp className="h-8 w-8" />;
      case 'premium-featured':
      case 'revenue-share':
        return <Crown className="h-8 w-8" />;
      default:
        return <Star className="h-8 w-8" />;
    }
  };

  const activeTiers = tiers?.filter(t => t.isActive).sort((a, b) => a.sortOrder - b.sortOrder) || [];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-primary/10 to-background py-20 px-4">
        <div className="container mx-auto max-w-4xl text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            Partner with Lovebirds
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Grow your business by connecting with couples planning their perfect dates
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="#packages">
              <Button size="lg" data-testid="button-view-packages">
                View Packages
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </a>
            <Button size="lg" variant="outline" onClick={() => setContactDialogOpen(true)} data-testid="button-contact-us">
              <Mail className="mr-2 h-4 w-4" />
              Contact Us
            </Button>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 px-4 bg-card/50">
        <div className="container mx-auto max-w-6xl">
          <h2 className="text-3xl font-bold text-center mb-12">Why Partner with Us?</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Reach More Customers
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Get discovered by couples actively planning dates in your area
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-primary" />
                  Build Your Reputation
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Showcase your business with photos, reviews, and detailed profiles
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Crown className="h-5 w-5 text-primary" />
                  Flexible Pricing
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Choose the plan that works for you - from flat fees to commission-based
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="packages" className="py-16 px-4">
        <div className="container mx-auto max-w-6xl">
          <h2 className="text-3xl font-bold text-center mb-4">Choose Your Package</h2>
          <p className="text-center text-muted-foreground mb-12">
            Select the partnership tier that best fits your business needs
          </p>

          {isLoading ? (
            <div className="grid md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-[500px]" />
              ))}
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-6">
              {activeTiers.map((tier) => (
                <Card
                  key={tier.id}
                  className={tier.isFeatured ? 'border-primary shadow-lg' : ''}
                  data-testid={`card-tier-${tier.slug}`}
                >
                  <CardHeader>
                    {tier.badgeLabel && (
                      <Badge className="w-fit mb-2" data-testid={`badge-${tier.slug}`}>
                        {tier.badgeLabel}
                      </Badge>
                    )}
                    <div className="flex items-center gap-3 mb-2">
                      <div className="text-primary">{getTierIcon(tier.slug)}</div>
                      <CardTitle>{tier.name}</CardTitle>
                    </div>
                    <div className="text-3xl font-bold" data-testid={`price-${tier.slug}`}>
                      {formatPrice(tier.priceAmount, tier.billingPeriod)}
                    </div>
                    <CardDescription>{tier.headline}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground">{tier.description}</p>
                    <ul className="space-y-2">
                      {tier.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm">
                          <Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  <CardFooter>
                    <Button
                      className="w-full"
                      variant={tier.isFeatured ? 'default' : 'outline'}
                      onClick={() => handleCheckout(tier)}
                      disabled={checkoutLoading === tier.id}
                      data-testid={`button-select-${tier.slug}`}
                    >
                      {checkoutLoading === tier.id ? 'Processing...' : 
                       tier.priceType === 'flat' ? 'Get Started' : 'Contact Us'}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Contact Dialog */}
      <Dialog open={contactDialogOpen} onOpenChange={setContactDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Contact Us About Partnership</DialogTitle>
            <DialogDescription>
              {selectedTier ? 
                `Interested in ${selectedTier.name}? Fill out the form below and we'll get back to you.` :
                "Tell us about your business and we'll help you find the perfect partnership option."
              }
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="businessName">Business Name *</Label>
              <Input
                id="businessName"
                value={contactForm.businessName}
                onChange={(e) => setContactForm({ ...contactForm, businessName: e.target.value })}
                placeholder="Your Business Name"
                data-testid="input-business-name"
              />
            </div>
            <div>
              <Label htmlFor="contactName">Contact Name *</Label>
              <Input
                id="contactName"
                value={contactForm.contactName}
                onChange={(e) => setContactForm({ ...contactForm, contactName: e.target.value })}
                placeholder="Your Name"
                data-testid="input-contact-name"
              />
            </div>
            <div>
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                placeholder="your@email.com"
                data-testid="input-email"
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                type="tel"
                value={contactForm.phone}
                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                placeholder="(555) 123-4567"
                data-testid="input-phone"
              />
            </div>
            <div>
              <Label htmlFor="message">Tell us about your business</Label>
              <Textarea
                id="message"
                value={contactForm.message}
                onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                placeholder="What type of business do you have? What are you looking for in a partnership?"
                rows={4}
                data-testid="textarea-message"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => contactMutation.mutate(contactForm)}
              disabled={!contactForm.businessName || !contactForm.contactName || !contactForm.email || contactMutation.isPending}
              data-testid="button-submit-contact"
            >
              {contactMutation.isPending ? 'Sending...' : 'Send Request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
