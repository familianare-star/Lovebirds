import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Building2, Package, CheckCircle2, Calendar, Mail, Phone, Globe, Info, DollarSign, CreditCard, TrendingUp, AlertCircle } from "lucide-react";
import { Link, useLocation } from "wouter";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

type BusinessEntity = {
  id: string;
  businessName: string;
  businessType: string | null;
  location: string | null;
  website: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  partnershipTierId: string | null;
  stripeAccountId: string | null;
  stripeAccountStatus: string | null;
  useAutomaticSplit: boolean;
  defaultRevenueSharePercent: number;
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
  amount: number;
  revenueShare: number;
};

type StripeConnectStatus = {
  connected: boolean;
  status?: string;
  accountId?: string;
};

export default function PartnerDashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: business, isLoading: businessLoading } = useQuery<BusinessEntity>({
    queryKey: ["/api/partner/business"],
    enabled: !!user?.isBusiness,
  });

  const { data: tier, isLoading: tierLoading } = useQuery<PartnershipTier>({
    queryKey: ["/api/partner/tier"],
    enabled: !!business?.partnershipTierId,
  });

  const { data: redemptions = [], isLoading: redemptionsLoading } = useQuery<Redemption[]>({
    queryKey: ["/api/partner/redemptions"],
    enabled: !!business,
  });

  const { data: stripeStatus, isLoading: stripeLoading } = useQuery<StripeConnectStatus>({
    queryKey: ["/api/partner/stripe-connect/status"],
    enabled: !!business,
    refetchInterval: 10000,
  });

  const connectStripeMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest<{ url: string }>("/api/partner/stripe-connect/start", {
        method: "POST",
      });
      return response;
    },
    onSuccess: (data) => {
      window.location.href = data.url;
    },
    onError: (error: any) => {
      toast({
        title: "Connection Failed",
        description: error.message || "Failed to start Stripe Connect onboarding",
        variant: "destructive",
      });
    },
  });

  const isLoading = authLoading || businessLoading;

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
    return null;
  }

  const formatPrice = (amount: number | null, billingPeriod: string | null) => {
    if (!amount) return "Custom Pricing";
    const price = (amount / 100).toFixed(0);
    return `$${price}/${billingPeriod || 'month'}`;
  };

  const totalEarnings = redemptions.reduce((sum, r) => sum + (r.revenueShare || 0), 0);
  const totalSales = redemptions.reduce((sum, r) => sum + r.amount, 0);

  return (
    <div className="min-h-screen bg-background">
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
        <div className="grid md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Earnings</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-earnings">
                ${(totalEarnings / 100).toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {business.defaultRevenueSharePercent}% revenue share
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-sales">
                ${(totalSales / 100).toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {redemptions.length} redemption{redemptions.length !== 1 ? 's' : ''}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Payment Method</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-lg font-semibold" data-testid="text-payment-method">
                {business.useAutomaticSplit ? 'Auto-Split' : 'Manual Payout'}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {business.useAutomaticSplit ? 'Via Stripe Connect' : 'Contact support'}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Stripe Connect Integration
            </CardTitle>
            <CardDescription>
              Connect your Stripe account to receive automatic payments
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {stripeLoading ? (
              <Skeleton className="h-20" />
            ) : stripeStatus?.connected ? (
              <Alert>
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertDescription className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-green-600">Stripe Connected</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Your payments are automatically split. You receive {business.defaultRevenueSharePercent}% directly to your Stripe account.
                    </p>
                  </div>
                  <Badge variant="secondary" className="flex-shrink-0">Active</Badge>
                </AlertDescription>
              </Alert>
            ) : (
              <div className="space-y-4">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <p className="font-medium mb-2">Stripe Not Connected</p>
                    <p className="text-sm mb-4">
                      Connect your Stripe account to enable automatic payment splits. You'll receive {business.defaultRevenueSharePercent}% of each sale directly to your account instantly.
                    </p>
                    <div className="space-y-2">
                      <div className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                        <span>Instant payouts after each redemption</span>
                      </div>
                      <div className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                        <span>No manual payout requests needed</span>
                      </div>
                      <div className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                        <span>Secure and automatic revenue sharing</span>
                      </div>
                    </div>
                  </AlertDescription>
                </Alert>
                <Button
                  onClick={() => connectStripeMutation.mutate()}
                  disabled={connectStripeMutation.isPending}
                  className="w-full"
                  data-testid="button-connect-stripe"
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  {connectStripeMutation.isPending ? 'Connecting...' : 'Connect Stripe Account'}
                </Button>
                <p className="text-xs text-muted-foreground">
                  You'll be redirected to Stripe to complete the onboarding process. This is secure and takes just a few minutes.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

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

        <Card>
          <CardHeader>
            <CardTitle>Recent Redemptions</CardTitle>
            <CardDescription>
              Track package redemptions and your earnings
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
                    className="flex items-center justify-between p-4 border rounded-lg hover-elevate"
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
                      <div className="flex items-center gap-4 mt-2 text-sm">
                        <span className="text-muted-foreground">
                          Sale: ${(redemption.amount / 100).toFixed(2)}
                        </span>
                        <span className="font-medium text-green-600">
                          Your Share: ${(redemption.revenueShare / 100).toFixed(2)}
                        </span>
                      </div>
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
