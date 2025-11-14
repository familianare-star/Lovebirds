import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Building2, Package, CheckCircle2, Calendar, Mail, Phone, Globe, Info, DollarSign, CreditCard, TrendingUp, AlertCircle, Plus, MapPin, Clock, Tag, Upload, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";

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

type Category = {
  id: string;
  name: string;
  description: string | null;
  icon: string;
};

type Activity = {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  location: string;
  imageUrl: string | null;
  priceRange: string | null;
  timeOfDay: string | null;
  duration: string | null;
  isPaid: boolean;
  price: number | null;
  status: string;
  createdAt: string;
};

const activityFormSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(200),
  description: z.string().min(10, "Description must be at least 10 characters"),
  categoryId: z.string().min(1, "Please select a category"),
  location: z.string().min(3, "Location is required"),
  imageUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  additionalImages: z.array(z.string().url()).max(7, "Maximum 7 images allowed").optional(),
  priceRange: z.string().optional(),
  timeOfDay: z.string().optional(),
  duration: z.string().optional(),
  price: z.string().refine((val) => !val || !isNaN(Number(val)) && Number(val) > 0, {
    message: "Price must be a positive number"
  }).optional(),
  revenueSharePercent: z.number().min(0).max(100).optional(),
});

const businessProfileFormSchema = z.object({
  businessName: z.string().min(1, "Business name is required").max(200),
  location: z.string().min(1, "Location is required").max(200),
  contactEmail: z.string().email("Invalid email address").max(200).optional().or(z.literal("")),
  contactPhone: z.string().max(50).optional().or(z.literal("")),
  website: z.string()
    .max(500)
    .optional()
    .or(z.literal(""))
    .transform((val) => {
      if (!val || val === "") return "";
      // Auto-prepend https:// if no protocol specified
      if (!val.startsWith("http://") && !val.startsWith("https://")) {
        return `https://${val}`;
      }
      return val;
    })
    .refine((val) => {
      if (!val || val === "") return true;
      try {
        new URL(val);
        return true;
      } catch {
        return false;
      }
    }, { message: "Invalid website URL" }),
});

export default function PartnerDashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false);
  const [isEditProfileDialogOpen, setIsEditProfileDialogOpen] = useState(false);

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

  const { data: categories = [], isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
    enabled: !!business,
  });

  const { data: activities = [], isLoading: activitiesLoading } = useQuery<Activity[]>({
    queryKey: ["/api/partner/activities"],
    enabled: !!business,
  });

  const connectStripeMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/partner/stripe-connect/start");
      return await response.json();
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

  const form = useForm<z.infer<typeof activityFormSchema>>({
    resolver: zodResolver(activityFormSchema),
    defaultValues: {
      title: "",
      description: "",
      categoryId: "",
      location: "",
      imageUrl: "",
      additionalImages: [],
      priceRange: "moderate",
      timeOfDay: "evening",
      duration: "2-3 hours",
      price: "",
      revenueSharePercent: 90,
    },
  });

  const submitActivityMutation = useMutation({
    mutationFn: async (data: z.infer<typeof activityFormSchema>) => {
      const payload = {
        ...data,
        isPaid: !!data.price && data.price !== "",
        price: data.price ? Math.round(Number(data.price) * 100) : null,
        imageUrl: data.additionalImages?.[0] || data.imageUrl || null,
        additionalImages: data.additionalImages || [],
        revenueSharePercent: data.revenueSharePercent || 90,
      };
      const response = await apiRequest("POST", "/api/partner/activities", payload);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Activity Submitted!",
        description: "Your activity has been submitted for admin approval.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/partner/activities"] });
      setIsSubmitDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Submission Failed",
        description: error.message || "Failed to submit activity",
        variant: "destructive",
      });
    },
  });

  const editProfileForm = useForm<z.infer<typeof businessProfileFormSchema>>({
    resolver: zodResolver(businessProfileFormSchema),
    defaultValues: {
      businessName: business?.businessName || "",
      location: business?.location || "",
      contactEmail: business?.contactEmail || "",
      contactPhone: business?.contactPhone || "",
      website: business?.website || "",
    },
  });

  // Update form defaults when business data loads
  useEffect(() => {
    if (business) {
      editProfileForm.reset({
        businessName: business.businessName,
        location: business.location || "",
        contactEmail: business.contactEmail || "",
        contactPhone: business.contactPhone || "",
        website: business.website || "",
      });
    }
  }, [business, editProfileForm]);

  const updateBusinessMutation = useMutation({
    mutationFn: async (data: z.infer<typeof businessProfileFormSchema>) => {
      const response = await apiRequest("PATCH", "/api/partner/business", data);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Profile Updated!",
        description: "Your business profile has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/partner/business"] });
      setIsEditProfileDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update business profile",
        variant: "destructive",
      });
    },
  });

  const isLoading = authLoading || businessLoading;

  useEffect(() => {
    if (!isLoading && user?.isBusiness && !business) {
      setLocation("/partners");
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
            <Link href="/partners">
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
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold mb-2">Partner Dashboard</h1>
              <p className="text-muted-foreground">Welcome back, {business.businessName}</p>
            </div>
            <Button 
              variant="outline" 
              onClick={() => setLocation("/")}
              data-testid="button-browse-activities"
            >
              Browse Activities
            </Button>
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
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle>Your Activities</CardTitle>
                <CardDescription>
                  Manage and track your submitted activities
                </CardDescription>
              </div>
              <Dialog open={isSubmitDialogOpen} onOpenChange={setIsSubmitDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-submit-activity">
                    <Plus className="mr-2 h-4 w-4" />
                    Submit Activity
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Submit New Activity</DialogTitle>
                    <DialogDescription>
                      Submit a paid activity for admin approval
                    </DialogDescription>
                  </DialogHeader>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit((data) => submitActivityMutation.mutate(data))} className="space-y-4">
                      <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Title</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., Skydiving for 2" {...field} data-testid="input-activity-title" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Describe the activity experience..." 
                                {...field} 
                                data-testid="input-activity-description"
                                className="min-h-24"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="grid md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="categoryId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Category</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid="select-category">
                                    <SelectValue placeholder="Select category" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {categories.map((cat) => (
                                    <SelectItem key={cat.id} value={cat.id}>
                                      {cat.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="price"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Price (USD)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  step="0.01"
                                  placeholder="299.99" 
                                  {...field} 
                                  data-testid="input-activity-price"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={form.control}
                        name="location"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Location</FormLabel>
                            <FormControl>
                              <Input placeholder="City, State" {...field} data-testid="input-activity-location" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="space-y-4 p-4 rounded-md bg-primary/5 border border-primary/20">
                        <div>
                          <FormLabel>Revenue Share</FormLabel>
                          <div className="flex items-center gap-3 mt-2">
                            <div className="flex-1 bg-card p-3 rounded-md border">
                              <div className="flex items-baseline gap-2">
                                <span className="text-3xl font-bold text-primary">{form.watch("revenueSharePercent") || 90}%</span>
                                <span className="text-sm text-muted-foreground">You earn</span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">
                                Default platform split (90% partner / 10% platform)
                              </p>
                            </div>
                            <div className="text-sm text-muted-foreground">
                              <p>Example: If sold for $100</p>
                              <p className="font-semibold text-foreground">You receive: ${((form.watch("revenueSharePercent") || 90) * 1).toFixed(2)}</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <FormLabel>Activity Images (up to 7)</FormLabel>
                        <FormField
                          control={form.control}
                          name="additionalImages"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <div className="space-y-3">
                                  {field.value && field.value.length > 0 && (
                                    <div className="grid grid-cols-3 gap-2">
                                      {field.value.map((url, index) => (
                                        <div key={index} className="relative group">
                                          <img 
                                            src={url} 
                                            alt={`Upload ${index + 1}`}
                                            className="w-full h-24 object-cover rounded border"
                                          />
                                          <Button
                                            type="button"
                                            variant="destructive"
                                            size="icon"
                                            className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                            onClick={() => {
                                              const newImages = field.value?.filter((_, i) => i !== index) || [];
                                              field.onChange(newImages);
                                            }}
                                            data-testid={`button-delete-image-${index}`}
                                          >
                                            <X className="h-3 w-3" />
                                          </Button>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  {(!field.value || field.value.length < 7) && (
                                    <ObjectUploader
                                      maxNumberOfFiles={7 - (field.value?.length || 0)}
                                      onGetUploadParameters={async () => {
                                        const response = await fetch("/api/object-storage/upload-url");
                                        const data = await response.json();
                                        return {
                                          method: "PUT" as const,
                                          url: data.uploadURL,
                                        };
                                      }}
                                      onComplete={(result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
                                        const uploadedUrls = result.successful
                                          ?.map(file => file.uploadURL?.split('?')[0])
                                          .filter((url): url is string => !!url) || [];
                                        const currentImages = field.value || [];
                                        field.onChange([...currentImages, ...uploadedUrls]);
                                      }}
                                      buttonVariant="outline"
                                    >
                                      <Upload className="mr-2 h-4 w-4" />
                                      Upload Images ({field.value?.length || 0}/7)
                                    </ObjectUploader>
                                  )}
                                  <p className="text-xs text-muted-foreground">
                                    Upload high-quality images of your activity. First image will be the main image.
                                  </p>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <div className="grid md:grid-cols-3 gap-4">
                        <FormField
                          control={form.control}
                          name="priceRange"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Price Range</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid="select-price-range">
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="free">Free</SelectItem>
                                  <SelectItem value="budget">Budget</SelectItem>
                                  <SelectItem value="moderate">Moderate</SelectItem>
                                  <SelectItem value="splurge">Splurge</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="timeOfDay"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Time of Day</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid="select-time-of-day">
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="morning">Morning</SelectItem>
                                  <SelectItem value="afternoon">Afternoon</SelectItem>
                                  <SelectItem value="evening">Evening</SelectItem>
                                  <SelectItem value="night">Night</SelectItem>
                                  <SelectItem value="all">All Day</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="duration"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Duration</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid="select-duration">
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="< 1 hour">Less than 1 hour</SelectItem>
                                  <SelectItem value="1-2 hours">1-2 hours</SelectItem>
                                  <SelectItem value="2-3 hours">2-3 hours</SelectItem>
                                  <SelectItem value="3-4 hours">3-4 hours</SelectItem>
                                  <SelectItem value="half day">Half day</SelectItem>
                                  <SelectItem value="full day">Full day</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-4">
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => setIsSubmitDialogOpen(false)}
                          data-testid="button-cancel-submit"
                        >
                          Cancel
                        </Button>
                        <Button 
                          type="submit" 
                          disabled={submitActivityMutation.isPending}
                          data-testid="button-confirm-submit"
                        >
                          {submitActivityMutation.isPending ? "Submitting..." : "Submit Activity"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            {activitiesLoading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <Skeleton key={i} className="h-24" />
                ))}
              </div>
            ) : activities.length === 0 ? (
              <div className="text-center py-12">
                <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No activities submitted yet</p>
                <p className="text-sm text-muted-foreground">
                  Submit your first paid activity to get started
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {activities.map((activity) => (
                  <div 
                    key={activity.id}
                    className="flex items-start gap-4 p-4 border rounded-lg hover-elevate"
                    data-testid={`activity-${activity.id}`}
                  >
                    {activity.imageUrl && (
                      <img 
                        src={activity.imageUrl} 
                        alt={activity.title}
                        className="w-20 h-20 object-cover rounded"
                      />
                    )}
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-semibold">{activity.title}</h3>
                        <Badge 
                          variant={
                            activity.status === 'approved' ? 'default' : 
                            activity.status === 'pending' ? 'secondary' : 
                            'destructive'
                          }
                          data-testid={`status-${activity.id}`}
                        >
                          {activity.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                        {activity.description}
                      </p>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        {activity.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {activity.location}
                          </span>
                        )}
                        {activity.isPaid && activity.price && (
                          <span className="flex items-center gap-1 font-medium text-foreground">
                            <DollarSign className="h-3 w-3" />
                            ${(activity.price / 100).toFixed(2)}
                          </span>
                        )}
                        {activity.timeOfDay && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {activity.timeOfDay}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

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

        <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Business Information
                </CardTitle>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsEditProfileDialogOpen(true)}
                  data-testid="button-edit-profile"
                >
                  Edit Profile
                </Button>
              </div>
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
                <a href="mailto:connect@lovebirds.agency">
                  <Button variant="outline" className="w-full" data-testid="button-contact-support">
                    <Mail className="mr-2 h-4 w-4" />
                    Contact Support
                  </Button>
                </a>
              </div>
            </CardContent>
          </Card>

        <Dialog open={isEditProfileDialogOpen} onOpenChange={setIsEditProfileDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Business Profile</DialogTitle>
              <DialogDescription>
                Update your business information and contact details
              </DialogDescription>
            </DialogHeader>
            <Form {...editProfileForm}>
              <form onSubmit={editProfileForm.handleSubmit((data) => updateBusinessMutation.mutate(data))} className="space-y-4">
                <FormField
                  control={editProfileForm.control}
                  name="businessName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Name *</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Your Business Name" 
                          {...field} 
                          disabled={updateBusinessMutation.isPending}
                          data-testid="input-business-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={editProfileForm.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Location *</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="City, State" 
                          {...field} 
                          disabled={updateBusinessMutation.isPending}
                          data-testid="input-business-location"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editProfileForm.control}
                  name="contactEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Email</FormLabel>
                      <FormControl>
                        <Input 
                          type="email"
                          placeholder="contact@yourbusiness.com" 
                          {...field} 
                          disabled={updateBusinessMutation.isPending}
                          data-testid="input-business-email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editProfileForm.control}
                  name="contactPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Phone</FormLabel>
                      <FormControl>
                        <Input 
                          type="tel"
                          placeholder="(555) 123-4567" 
                          {...field} 
                          disabled={updateBusinessMutation.isPending}
                          data-testid="input-business-phone"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editProfileForm.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Website</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="yourbusiness.com or https://yourbusiness.com" 
                          {...field} 
                          disabled={updateBusinessMutation.isPending}
                          data-testid="input-business-website"
                        />
                      </FormControl>
                      <FormDescription className="text-xs">
                        Enter your website URL (https:// will be added automatically)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-3 justify-end pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEditProfileDialogOpen(false)}
                    disabled={updateBusinessMutation.isPending}
                    data-testid="button-cancel-edit"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={updateBusinessMutation.isPending}
                    data-testid="button-save-profile"
                  >
                    {updateBusinessMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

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
      </div>
    </div>
  );
}
