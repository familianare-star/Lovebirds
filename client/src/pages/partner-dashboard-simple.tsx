import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Building2, Package, CheckCircle2, Calendar, Mail, Phone, Globe, Info } from "lucide-react";
import { Link, useLocation } from "wouter";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect } from "react";

type BusinessEntity = {
  id: string;
  businessName: string;
  businessType: string | null;
  location: string | null;
  website: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  partnershipTierId: string | null;
};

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
};

type Redemption = {
  id: string;
  code: string;
  redeemedAt: string;
  packageName: string;
  customerName: string | null;
};

export default function PartnerDashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();

  // Fetch business entity
  const { data: business, isLoading: businessLoading } = useQuery<BusinessEntity>({
    queryKey: ["/api/partner/business"],
    enabled: !!user?.isBusiness,
  });

  // Fetch partnership tier info
  const { data: tier, isLoading: tierLoading } = useQuery<PartnershipTier>({
    queryKey: ["/api/partner/tier"],
    enabled: !!business?.partnershipTierId,
  });

  // Fetch redemptions
  const { data: redemptions = [], isLoading: redemptionsLoading } = useQuery<Redemption[]>({
    queryKey: ["/api/partner/redemptions"],
    enabled: !!business,
  });

  const isLoading = authLoading || businessLoading;

  // Redirect to become-partner if user is flagged as business but has no business entity
  useEffect(() => {
    if (!isLoading && user?.isBusiness && !business) {
      setLocation("/become-partner");
    }
  }, [isLoading, user, business, setLocation]);

  if (isLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid md:grid-cols-2 gap-6">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!user?.isBusiness) {
    return (
      <div className="container mx-auto p-6">
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            You don't have partner access yet.{" "}
            <Link href="/become-partner">
              <a className="underline font-medium">Become a partner</a>
            </Link>{" "}
            to get started.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!business) {
    return null; // Will redirect via useEffect
  }

  const formatPrice = (amount: number | null, billingPeriod: string | null) => {
    if (!amount) return "Custom Pricing";
    const price = (amount / 100).toFixed(0);
    return `$${price}/${billingPeriod || 'month'}`;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b">
        <div className="container mx-auto p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">Partner Dashboard</h1>
              <p className="text-muted-foreground">Welcome back, {business.businessName}</p>
            </div>
            <Link href="/become-partner">
              <Button variant="outline" data-testid="button-view-packages">
                View All Packages
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="container mx-auto p-6 space-y-6">
        {/* Current Package Card */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Your Partnership Package
              </CardTitle>
            </CardHeader>
            <CardContent>
              {tierLoading ? (
                <Skeleton className="h-32" />
              ) : tier ? (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-2xl font-bold">{tier.name}</h3>
                      <Badge variant="secondary">{tier.priceType === 'rev_share' ? 'Commission' : 'Subscription'}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">{tier.headline}</p>
                    <p className="text-xl font-semibold">{formatPrice(tier.priceAmount, tier.billingPeriod)}</p>
                  </div>
                  
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Package Features:</p>
                    <ul className="space-y-1">
                      {tier.features.slice(0, 5).map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">No package information available</p>
              )}
            </CardContent>
          </Card>

          {/* Business Info Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Business Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm font-medium mb-1">Business Name</p>
                <p className="text-muted-foreground">{business.businessName}</p>
              </div>
              
              {business.location && (
                <div>
                  <p className="text-sm font-medium mb-1">Location</p>
                  <p className="text-muted-foreground">{business.location}</p>
                </div>
              )}

              {business.contactEmail && (
                <div>
                  <p className="text-sm font-medium mb-1 flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    Contact Email
                  </p>
                  <p className="text-muted-foreground">{business.contactEmail}</p>
                </div>
              )}

              {business.contactPhone && (
                <div>
                  <p className="text-sm font-medium mb-1 flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    Phone
                  </p>
                  <p className="text-muted-foreground">{business.contactPhone}</p>
                </div>
              )}

              {business.website && (
                <div>
                  <p className="text-sm font-medium mb-1 flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    Website
                  </p>
                  <a 
                    href={business.website} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    {business.website}
                  </a>
                </div>
              )}

              <div className="pt-4">
                <a href="mailto:partners@lovebirds.agency">
                  <Button variant="outline" className="w-full" data-testid="button-contact-support">
                    <Mail className="mr-2 h-4 w-4" />
                    Contact Support
                  </Button>
                </a>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Redemptions Card */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Redemptions</CardTitle>
            <CardDescription>
              Track package redemptions from your customers
            </CardDescription>
          </CardHeader>
          <CardContent>
            {redemptionsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16" />
                ))}
              </div>
            ) : redemptions.length === 0 ? (
              <div className="text-center py-12">
                <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No redemptions yet</p>
                <p className="text-sm text-muted-foreground">
                  Redemptions will appear here when customers purchase and redeem packages
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {redemptions.map((redemption) => (
                  <div 
                    key={redemption.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                    data-testid={`redemption-${redemption.id}`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium">{redemption.packageName}</p>
                        <Badge variant="secondary">{redemption.code}</Badge>
                      </div>
                      {redemption.customerName && (
                        <p className="text-sm text-muted-foreground">
                          Customer: {redemption.customerName}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      {format(new Date(redemption.redeemedAt), 'MMM dd, yyyy')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Help Section */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            Need help or want to upgrade your package?{" "}
            <a href="mailto:partners@lovebirds.agency" className="underline font-medium">
              Contact our partner team
            </a>
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}
