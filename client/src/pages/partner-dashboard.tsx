import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Building2, TrendingUp, Tag, DollarSign, Users, BarChart3, Edit, Save, X, ScanLine, CheckCircle2, XCircle, MessageCircle, Target, Megaphone, LineChart } from "lucide-react";
import { Link } from "wouter";
import { useState, useEffect } from "react";
import type { BusinessEntity, PartnerPromoCode, PartnerTransaction } from "@shared/schema";

export default function PartnerDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    businessName: "",
    businessType: "",
    location: "",
    website: "",
    description: "",
    contactEmail: "",
    contactPhone: "",
  });
  const [redemptionCode, setRedemptionCode] = useState("");
  const [validationResult, setValidationResult] = useState<any>(null);

  // Fetch business entity
  const { data: business, isLoading: businessLoading } = useQuery<BusinessEntity>({
    queryKey: ["/api/partner/business"],
    enabled: !!user?.isBusiness,
  });

  // Fetch promo codes
  const { data: promoCodes = [], isLoading: promoCodesLoading } = useQuery<PartnerPromoCode[]>({
    queryKey: ["/api/partner/promo-codes"],
    enabled: !!user?.isBusiness && !!business,
  });

  // Fetch transactions
  const { data: transactions = [], isLoading: transactionsLoading } = useQuery<PartnerTransaction[]>({
    queryKey: ["/api/partner/transactions"],
    enabled: !!user?.isBusiness && !!business,
  });

  // Fetch revenue stats
  const { data: revenueStats } = useQuery<{
    totalRevenue: number;
    revenueShare: number;
    transactionCount: number;
  }>({
    queryKey: ["/api/partner/revenue-stats"],
    enabled: !!user?.isBusiness && !!business,
  });

  // Fetch pending payouts
  const { data: pendingPayouts } = useQuery<{
    pendingAmount: number;
  }>({
    queryKey: ["/api/partner/pending-payouts"],
    enabled: !!user?.isBusiness && !!business,
  });

  // Fetch Stripe Connect status
  const { data: stripeStatus, refetch: refetchStripeStatus } = useQuery<{
    connected: boolean;
    status: string;
    accountId?: string;
  }>({
    queryKey: ["/api/partner/stripe-connect/status"],
    enabled: !!user?.isBusiness && !!business,
  });

  // Stripe Connect mutation
  const connectStripeMutation = useMutation({
    mutationFn: async () => {
      console.log("🔵 Starting Stripe Connect...");
      const response = await fetch("/api/partner/stripe-connect/start", {
        credentials: "include",
      });
      console.log("🔵 Stripe Connect response status:", response.status);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("🔴 Stripe Connect error:", errorData);
        throw new Error(errorData.message || "Failed to start Stripe Connect");
      }
      
      const data = await response.json();
      console.log("🔵 Stripe Connect success:", data);
      return data;
    },
    onSuccess: (data) => {
      console.log("🔵 Redirecting to:", data.url);
      window.location.href = data.url;
    },
    onError: (error: any) => {
      console.error("🔴 Stripe Connect mutation error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to connect Stripe account",
        variant: "destructive",
      });
    },
  });

  // Update business mutation
  const updateBusinessMutation = useMutation({
    mutationFn: async (data: Partial<BusinessEntity>) => {
      return await apiRequest("PATCH", "/api/partner/business", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partner/business"] });
      toast({
        title: "Success",
        description: "Business profile updated successfully",
      });
      setIsEditing(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update business profile",
        variant: "destructive",
      });
    },
  });

  // Redemption mutation
  const redeemMutation = useMutation({
    mutationFn: async (code: string) => {
      const response = await apiRequest("POST", "/api/redeem", { redemptionCode: code });
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Success",
        description: `Package "${data.package.name}" redeemed successfully!`,
      });
      setRedemptionCode("");
      setValidationResult(null);
    },
    onError: (error: any) => {
      toast({
        title: "Redemption Failed",
        description: error.message || "Invalid or already redeemed code",
        variant: "destructive",
      });
    },
  });

  const handleValidate = async () => {
    if (!redemptionCode.trim()) {
      toast({
        title: "Error",
        description: "Please enter a redemption code",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch(`/api/redeem/validate/${redemptionCode.trim()}`, {
        credentials: "include",
      });
      
      if (response.ok) {
        const data = await response.json();
        setValidationResult({ valid: true, ...data });
      } else {
        const error = await response.json();
        setValidationResult({ valid: false, message: error.message });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to validate code",
        variant: "destructive",
      });
    }
  };

  const handleRedeem = () => {
    if (validationResult?.valid) {
      redeemMutation.mutate(redemptionCode.trim());
    }
  };

  // Initialize form data when business loads (useEffect to prevent render loop)
  useEffect(() => {
    if (business) {
      setFormData({
        businessName: business.businessName || "",
        businessType: business.businessType || "",
        location: business.location || "",
        website: business.website || "",
        description: business.description || "",
        contactEmail: business.contactEmail || "",
        contactPhone: business.contactPhone || "",
      });
    }
  }, [business]);

  // Check for Stripe Connect redirect
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('stripe_success') === 'true') {
      refetchStripeStatus();
      toast({
        title: "Success",
        description: "Stripe account connected successfully!",
      });
      window.history.replaceState({}, '', '/partner-dashboard');
    } else if (params.get('stripe_refresh') === 'true') {
      toast({
        title: "Setup Required",
        description: "Please complete your Stripe account setup",
        variant: "destructive",
      });
      window.history.replaceState({}, '', '/partner-dashboard');
    }
  }, [toast, refetchStripeStatus]);

  const handleSave = () => {
    updateBusinessMutation.mutate(formData);
  };

  const handleCancel = () => {
    if (business) {
      setFormData({
        businessName: business.businessName || "",
        businessType: business.businessType || "",
        location: business.location || "",
        website: business.website || "",
        description: business.description || "",
        contactEmail: business.contactEmail || "",
        contactPhone: business.contactPhone || "",
      });
    }
    setIsEditing(false);
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="font-serif text-3xl font-semibold mb-4">Partner Login Required</h1>
        <p className="text-muted-foreground mb-6">Please log in to access your partner dashboard.</p>
        <Button asChild data-testid="button-login">
          <a href="/api/login">Log in with Replit</a>
        </Button>
      </div>
    );
  }

  if (!user.isBusiness) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="font-serif text-3xl font-semibold mb-4">Access Denied</h1>
        <p className="text-muted-foreground">This page is only accessible to business partners.</p>
      </div>
    );
  }

  if (businessLoading) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground">Loading dashboard...</p>
      </div>
    );
  }

  if (!business) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="font-serif text-3xl font-semibold mb-4">No Business Found</h1>
        <p className="text-muted-foreground">Your business entity hasn't been set up yet. Please contact support.</p>
      </div>
    );
  }

  const activePromoCodes = promoCodes.filter(code => code.isActive);
  const totalUsage = transactions.length;
  const displayRevenue = revenueStats?.totalRevenue || 0;
  const displayRevenueShare = revenueStats?.revenueShare || 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary/10 to-primary/5 border-b">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="font-serif text-3xl font-semibold mb-2" data-testid="text-business-name">
                {business.businessName}
              </h1>
              <p className="text-muted-foreground">Partner Dashboard</p>
            </div>
            <Badge variant="default" className="text-sm">
              Active Partner
            </Badge>
          </div>
        </div>
      </div>

      {/* Info Banner - Stripe Connect Optional */}
      {stripeStatus !== undefined && !stripeStatus?.connected && (
        <div className="container mx-auto px-4 pt-6">
          <div className="bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-4 mb-2">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <h3 className="font-semibold text-blue-900 mb-1">Your dashboard is ready to use!</h3>
                <p className="text-sm text-blue-800">
                  Access all features including analytics, promo codes, transactions, and redemptions. 
                  Stripe Connect is optional and only needed for automatic payment splits.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stats Overview */}
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card data-testid="card-total-revenue">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-revenue">
                ${(displayRevenue / 100).toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Generated through bookings
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-revenue-share">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Your Earnings</CardTitle>
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-earnings">
                ${(displayRevenueShare / 100).toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Revenue share earned
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-promo-codes">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Promo Codes</CardTitle>
              <Tag className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-promo-count">
                {activePromoCodes.length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Available for customers
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-total-bookings">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Bookings</CardTitle>
              <Users className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-bookings">
                {totalUsage}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Via promo codes
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Partner Growth Suite */}
        <Card>
          <CardHeader>
            <CardTitle>Partner Growth Suite</CardTitle>
            <CardDescription>Advanced tools to grow your business</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Link href="/partner/analytics">
                <Card className="cursor-pointer hover-elevate active-elevate-2" data-testid="card-nav-analytics">
                  <CardHeader className="space-y-0 pb-2">
                    <div className="flex items-center gap-2">
                      <LineChart className="h-5 w-5 text-primary" />
                      <CardTitle className="text-sm font-medium">Analytics</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">
                      Track performance, conversions, and customer insights
                    </p>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/partner/campaigns">
                <Card className="cursor-pointer hover-elevate active-elevate-2" data-testid="card-nav-campaigns">
                  <CardHeader className="space-y-0 pb-2">
                    <div className="flex items-center gap-2">
                      <Megaphone className="h-5 w-5 text-primary" />
                      <CardTitle className="text-sm font-medium">Campaigns</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">
                      Create and manage promotional campaigns
                    </p>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/partner/communications">
                <Card className="cursor-pointer hover-elevate active-elevate-2" data-testid="card-nav-communications">
                  <CardHeader className="space-y-0 pb-2">
                    <div className="flex items-center gap-2">
                      <MessageCircle className="h-5 w-5 text-primary" />
                      <CardTitle className="text-sm font-medium">Communications</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">
                      Messages and platform announcements
                    </p>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/partner/milestones">
                <Card className="cursor-pointer hover-elevate active-elevate-2" data-testid="card-nav-milestones">
                  <CardHeader className="space-y-0 pb-2">
                    <div className="flex items-center gap-2">
                      <Target className="h-5 w-5 text-primary" />
                      <CardTitle className="text-sm font-medium">Milestones</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">
                      Track achievements and set business goals
                    </p>
                  </CardContent>
                </Card>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Tabs for different sections */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview" data-testid="tab-overview">
              <Building2 className="w-4 h-4 mr-2" />
              Business Profile
            </TabsTrigger>
            <TabsTrigger value="redemptions" data-testid="tab-redemptions">
              <ScanLine className="w-4 h-4 mr-2" />
              Redeem Codes
            </TabsTrigger>
            <TabsTrigger value="promo-codes" data-testid="tab-promo-codes">
              <Tag className="w-4 h-4 mr-2" />
              Promo Codes
            </TabsTrigger>
            <TabsTrigger value="transactions" data-testid="tab-transactions">
              <BarChart3 className="w-4 h-4 mr-2" />
              Transactions
            </TabsTrigger>
          </TabsList>

          {/* Business Profile Tab */}
          <TabsContent value="overview" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <CardTitle>Business Information</CardTitle>
                    <CardDescription>Manage your business profile and contact details</CardDescription>
                  </div>
                  {!isEditing ? (
                    <Button onClick={() => setIsEditing(true)} data-testid="button-edit-profile">
                      <Edit className="w-4 h-4 mr-2" />
                      Edit Profile
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button onClick={handleSave} disabled={updateBusinessMutation.isPending} data-testid="button-save-profile">
                        <Save className="w-4 h-4 mr-2" />
                        Save
                      </Button>
                      <Button variant="outline" onClick={handleCancel} data-testid="button-cancel-edit">
                        <X className="w-4 h-4 mr-2" />
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="businessName">Business Name</Label>
                    <Input
                      id="businessName"
                      value={formData.businessName}
                      onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                      disabled={!isEditing}
                      data-testid="input-business-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="businessType">Business Type</Label>
                    <Input
                      id="businessType"
                      value={formData.businessType}
                      onChange={(e) => setFormData({ ...formData, businessType: e.target.value })}
                      disabled={!isEditing}
                      data-testid="input-business-type"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      disabled={!isEditing}
                      data-testid="input-location"
                    />
                  </div>
                  <div>
                    <Label htmlFor="website">Website</Label>
                    <Input
                      id="website"
                      type="url"
                      value={formData.website}
                      onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                      disabled={!isEditing}
                      data-testid="input-website"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="contactEmail">Contact Email</Label>
                    <Input
                      id="contactEmail"
                      type="email"
                      value={formData.contactEmail}
                      onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                      disabled={!isEditing}
                      data-testid="input-contact-email"
                    />
                  </div>
                  <div>
                    <Label htmlFor="contactPhone">Contact Phone</Label>
                    <Input
                      id="contactPhone"
                      type="tel"
                      value={formData.contactPhone}
                      onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                      disabled={!isEditing}
                      data-testid="input-contact-phone"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">Business Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    disabled={!isEditing}
                    rows={4}
                    data-testid="input-description"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Payment Settings Card */}
            <Card>
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
                <CardDescription>Choose how you receive payments</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {!stripeStatus?.connected && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-semibold text-blue-900 mb-2">Stripe Connect (Optional)</h4>
                    <p className="text-sm text-blue-800 mb-3">
                      <strong>Optional:</strong> Connect your Stripe account to enable automatic payment splits. 
                      Without this, you'll receive manual payouts tracked by our platform - both options work great!
                    </p>
                    <Button
                      onClick={() => connectStripeMutation.mutate()}
                      disabled={connectStripeMutation.isPending}
                      data-testid="button-connect-stripe"
                    >
                      {connectStripeMutation.isPending ? "Connecting..." : "Connect Stripe (Optional)"}
                    </Button>
                  </div>
                )}

                {stripeStatus?.connected && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-green-800">
                      <CheckCircle2 className="w-5 h-5" />
                      <span className="font-semibold">Stripe Account Connected</span>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <Label htmlFor="auto-split-toggle" className="text-base font-semibold">
                      Automatic Split Payments
                    </Label>
                    <p className="text-sm text-muted-foreground mt-1">
                      {business.useAutomaticSplit 
                        ? "✓ Enabled - Payments split automatically via Stripe Connect" 
                        : "Manual payouts - Platform tracks what you're owed"}
                    </p>
                  </div>
                  <Switch
                    id="auto-split-toggle"
                    checked={business.useAutomaticSplit || false}
                    onCheckedChange={(checked) => {
                      if (checked && !stripeStatus?.connected) {
                        toast({
                          title: "Stripe Required",
                          description: "Please connect your Stripe account first",
                          variant: "destructive",
                        });
                        return;
                      }
                      updateBusinessMutation.mutate({ 
                        useAutomaticSplit: checked 
                      });
                    }}
                    disabled={updateBusinessMutation.isPending || !stripeStatus?.connected}
                    data-testid="switch-automatic-split"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <span className="text-sm font-medium">Your Revenue Share</span>
                    <span className="text-lg font-bold">{business.defaultRevenueSharePercent || 80}%</span>
                  </div>
                  {!business.useAutomaticSplit && (
                    <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                      <span className="text-sm font-medium">Pending Payouts</span>
                      <span className="text-lg font-bold" data-testid="text-pending-payouts">
                        ${((pendingPayouts?.pendingAmount || 0) / 100).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Redemption Tab */}
          <TabsContent value="redemptions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Redeem Package Codes</CardTitle>
                <CardDescription>
                  Validate and redeem customer purchase codes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <div className="flex-1">
                    <Input
                      placeholder="Enter redemption code (e.g., LB-ABC123)"
                      value={redemptionCode}
                      onChange={(e) => {
                        setRedemptionCode(e.target.value.toUpperCase());
                        setValidationResult(null);
                      }}
                      data-testid="input-redemption-code"
                      className="font-mono text-lg"
                    />
                  </div>
                  <Button
                    onClick={handleValidate}
                    disabled={!redemptionCode.trim()}
                    data-testid="button-validate-code"
                  >
                    <ScanLine className="w-4 h-4 mr-2" />
                    Validate
                  </Button>
                </div>

                {validationResult && (
                  <Card className={validationResult.valid ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
                    <CardContent className="pt-6">
                      {validationResult.valid ? (
                        <div className="space-y-4">
                          <div className="flex items-center gap-2 text-green-700">
                            <CheckCircle2 className="w-5 h-5" />
                            <span className="font-semibold">Valid Code - Ready to Redeem</span>
                          </div>
                          
                          <div className="space-y-2">
                            <div>
                              <p className="text-sm text-muted-foreground">Package</p>
                              <p className="font-semibold text-lg">{validationResult.package.name}</p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Description</p>
                              <p className="text-sm">{validationResult.package.description}</p>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <p className="text-sm text-muted-foreground">Amount Paid</p>
                                <p className="font-semibold">${(validationResult.amount / 100).toFixed(2)}</p>
                              </div>
                              <div>
                                <p className="text-sm text-muted-foreground">Purchase Date</p>
                                <p className="text-sm">
                                  {new Date(validationResult.purchaseDate).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                          </div>

                          <Button
                            onClick={handleRedeem}
                            className="w-full"
                            disabled={redeemMutation.isPending}
                            data-testid="button-redeem"
                          >
                            {redeemMutation.isPending ? "Redeeming..." : "Confirm Redemption"}
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-red-700">
                          <XCircle className="w-5 h-5" />
                          <span className="font-semibold">{validationResult.message || "Invalid or already redeemed code"}</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Promo Codes Tab */}
          <TabsContent value="promo-codes" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Your Promo Codes</CardTitle>
                <CardDescription>
                  Share these codes with customers to track bookings and earn revenue share
                </CardDescription>
              </CardHeader>
              <CardContent>
                {promoCodesLoading ? (
                  <p className="text-muted-foreground">Loading promo codes...</p>
                ) : promoCodes.length === 0 ? (
                  <div className="text-center py-8">
                    <Tag className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-muted-foreground">No promo codes available yet.</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      Contact support to request promo codes for your business.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {promoCodes.map((code) => (
                      <Card key={code.id} className="p-4" data-testid={`card-promo-${code.code}`}>
                        <div className="flex items-center justify-between flex-wrap gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <code className="text-lg font-mono font-bold" data-testid={`text-code-${code.code}`}>
                                {code.code}
                              </code>
                              {code.isActive ? (
                                <Badge variant="default">Active</Badge>
                              ) : (
                                <Badge variant="secondary">Inactive</Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Revenue Share: {code.revenueSharePercent}%
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-muted-foreground">
                              Created {new Date(code.createdAt!).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Transactions Tab */}
          <TabsContent value="transactions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Transaction History</CardTitle>
                <CardDescription>View all bookings made with your promo codes</CardDescription>
              </CardHeader>
              <CardContent>
                {transactionsLoading ? (
                  <p className="text-muted-foreground">Loading transactions...</p>
                ) : transactions.length === 0 ? (
                  <div className="text-center py-8">
                    <BarChart3 className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-muted-foreground">No transactions yet.</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      Transactions will appear here when customers use your promo codes.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {transactions.map((transaction) => (
                      <Card key={transaction.id} className="p-4" data-testid={`card-transaction-${transaction.id}`}>
                        <div className="flex items-center justify-between flex-wrap gap-4">
                          <div className="flex-1">
                            <p className="font-medium mb-1" data-testid={`text-transaction-id-${transaction.id}`}>
                              Transaction #{transaction.externalTransactionId || transaction.id}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {new Date(transaction.transactionDate!).toLocaleString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-lg">
                              ${(transaction.amount / 100).toFixed(2)}
                            </p>
                            {transaction.revenueShareAmount && (
                              <p className="text-sm text-muted-foreground">
                                Your share: ${(transaction.revenueShareAmount / 100).toFixed(2)}
                              </p>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
