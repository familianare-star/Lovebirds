import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, ArrowLeft, MapPin, Lightbulb, User, Building2, Check, X, ArrowUp, ArrowDown, Package, DollarSign, CreditCard, TrendingUp, Copy, Star, Mail, ChevronRight, Gift, CheckCircle2, Clock, Globe, Database } from "lucide-react";
import type { Category, ActivityWithCategory, InsertActivity, InsertCategory, SuggestionWithUser, UserWithStats, PartnerContactWithUser, PartnershipTier, InsertPartnershipTier, BusinessEntity, Package as DatePackage, InsertPackage, PartnerPromoCode, PartnerTransaction, ProspectBusinessWithCategory } from "@shared/schema";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { formatDistanceToNow } from "date-fns";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";
import { AIInsights, ContentModerator, DescriptionEnhancer } from "@/components/admin-ai-features";
import { TipSettingsAdmin } from "@/components/tip-settings-admin";
import { FEATURE_FLAGS } from "@shared/featureFlags";
import { FetchPlacesPhotoButton } from "@/components/FetchPlacesPhotoButton";
import { DatabaseDiagnostic } from "@/components/DatabaseDiagnostic";
import { IngestionManager } from "@/components/IngestionManager";

function PartnerDetailsSection({ partnerId, isExpanded }: { partnerId: string; isExpanded: boolean }) {
  const { toast } = useToast();
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState<Partial<BusinessEntity>>({});

  const { data: business, isLoading: businessLoading, error: businessError } = useQuery<BusinessEntity>({
    queryKey: ["/api/admin/partners", partnerId, "business"],
    enabled: !!partnerId && isExpanded,
  });

  const { data: revenueStats, isLoading: statsLoading, error: statsError } = useQuery<{
    totalRevenue: number;
    totalRevenueShare: number;
    transactionCount: number;
  }>({
    queryKey: ["/api/admin/partners", partnerId, "revenue-stats"],
    enabled: !!partnerId && isExpanded,
  });

  const { data: promoCodes, isLoading: promoCodesLoading, error: promoCodesError } = useQuery<PartnerPromoCode[]>({
    queryKey: ["/api/admin/partners", partnerId, "promo-codes"],
    enabled: FEATURE_FLAGS.PROMO_CODES && !!partnerId && isExpanded,
  });

  const { data: transactions, isLoading: transactionsLoading, error: transactionsError } = useQuery<PartnerTransaction[]>({
    queryKey: ["/api/admin/partners", partnerId, "transactions"],
    enabled: FEATURE_FLAGS.PROMO_CODES && !!partnerId && isExpanded,
  });

  const updateBusinessMutation = useMutation({
    mutationFn: async (data: Partial<BusinessEntity>) => {
      return await apiRequest("PATCH", `/api/admin/partners/${partnerId}/business`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/partners", partnerId, "business"] });
      toast({ title: "Success", description: "Business profile updated" });
      setEditMode(false);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to update business profile", variant: "destructive" });
    },
  });

  useEffect(() => {
    if (business && !editMode) {
      setFormData({
        businessName: business.businessName,
        businessType: business.businessType,
        location: business.location,
        website: business.website || '',
        description: business.description || '',
        contactEmail: business.contactEmail || '',
        contactPhone: business.contactPhone || '',
      });
    }
  }, [business, editMode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateBusinessMutation.mutate(formData);
  };

  if (businessLoading) {
    return <div className="py-8 text-center text-muted-foreground">Loading partner details...</div>;
  }

  if (!business) {
    return <div className="py-8 text-center text-muted-foreground">No business profile found</div>;
  }

  return (
    <div className="mt-6 pt-6 border-t">
      <Tabs defaultValue="profile" className="w-full">
        <TabsList className={`grid w-full mb-6 ${FEATURE_FLAGS.PROMO_CODES ? 'grid-cols-4' : 'grid-cols-2'}`}>
          <TabsTrigger value="profile" data-testid="tab-partner-profile">Profile</TabsTrigger>
          <TabsTrigger value="analytics" data-testid="tab-partner-analytics">Analytics</TabsTrigger>
          {FEATURE_FLAGS.PROMO_CODES && (
            <>
              <TabsTrigger value="promo-codes" data-testid="tab-partner-promo-codes">Promo Codes</TabsTrigger>
              <TabsTrigger value="transactions" data-testid="tab-partner-transactions">Transactions</TabsTrigger>
            </>
          )}
        </TabsList>

        <TabsContent value="profile" className="space-y-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-serif text-lg font-medium">Business Profile</h3>
            {!editMode ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setEditMode(true)}
                data-testid="button-edit-partner-profile"
              >
                <Pencil className="w-4 h-4 mr-1" />
                Edit
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditMode(false)}
                  data-testid="button-cancel-edit-partner"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleSubmit}
                  disabled={updateBusinessMutation.isPending}
                  data-testid="button-save-partner-profile"
                >
                  Save Changes
                </Button>
              </div>
            )}
          </div>

          {!editMode ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Business Name</Label>
                  <p className="font-medium">{business.businessName}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Business Type</Label>
                  <p className="font-medium">{business.businessType}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Location</Label>
                  <p className="font-medium">{business.location}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Website</Label>
                  <p className="font-medium break-all">
                    {business.website ? (
                      <a href={business.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                        {business.website}
                      </a>
                    ) : 'Not provided'}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Contact Email</Label>
                  <p className="font-medium break-all">{business.contactEmail || 'Not provided'}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Contact Phone</Label>
                  <p className="font-medium">{business.contactPhone || 'Not provided'}</p>
                </div>
              </div>
              {business.description && (
                <div>
                  <Label className="text-muted-foreground">Description</Label>
                  <p className="font-medium">{business.description}</p>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="businessName">Business Name</Label>
                  <Input
                    id="businessName"
                    value={formData.businessName || ''}
                    onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                    data-testid="input-partner-business-name"
                  />
                </div>
                <div>
                  <Label htmlFor="businessType">Business Type</Label>
                  <Input
                    id="businessType"
                    value={formData.businessType || ''}
                    onChange={(e) => setFormData({ ...formData, businessType: e.target.value })}
                    data-testid="input-partner-business-type"
                  />
                </div>
                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={formData.location || ''}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    data-testid="input-partner-location"
                  />
                </div>
                <div>
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    type="url"
                    value={formData.website || ''}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    data-testid="input-partner-website"
                  />
                </div>
                <div>
                  <Label htmlFor="contactEmail">Contact Email</Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    value={formData.contactEmail || ''}
                    onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                    data-testid="input-partner-contact-email"
                  />
                </div>
                <div>
                  <Label htmlFor="contactPhone">Contact Phone</Label>
                  <Input
                    id="contactPhone"
                    type="tel"
                    value={formData.contactPhone || ''}
                    onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                    data-testid="input-partner-contact-phone"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  data-testid="input-partner-description"
                />
              </div>
            </form>
          )}
        </TabsContent>

        <TabsContent value="analytics">
          {statsLoading ? (
            <div className="text-center text-muted-foreground">Loading analytics...</div>
          ) : statsError ? (
            <div className="text-center text-destructive">Failed to load analytics. Please try again.</div>
          ) : revenueStats ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="p-6">
                <div className="flex items-center gap-3 mb-2">
                  <DollarSign className="w-5 h-5 text-muted-foreground" />
                  <h4 className="text-sm font-medium text-muted-foreground">Total Revenue</h4>
                </div>
                <p className="text-2xl font-bold" data-testid="text-total-revenue">
                  ${((revenueStats.totalRevenue || 0) / 100).toFixed(2)}
                </p>
              </Card>
              <Card className="p-6">
                <div className="flex items-center gap-3 mb-2">
                  <TrendingUp className="w-5 h-5 text-muted-foreground" />
                  <h4 className="text-sm font-medium text-muted-foreground">Revenue Share</h4>
                </div>
                <p className="text-2xl font-bold" data-testid="text-revenue-share">
                  ${((revenueStats.totalRevenueShare || 0) / 100).toFixed(2)}
                </p>
              </Card>
              <Card className="p-6">
                <div className="flex items-center gap-3 mb-2">
                  <CreditCard className="w-5 h-5 text-muted-foreground" />
                  <h4 className="text-sm font-medium text-muted-foreground">Transactions</h4>
                </div>
                <p className="text-2xl font-bold" data-testid="text-transaction-count">
                  {revenueStats.transactionCount || 0}
                </p>
              </Card>
            </div>
          ) : (
            <div className="text-center text-muted-foreground">No analytics data available</div>
          )}
        </TabsContent>

        {FEATURE_FLAGS.PROMO_CODES && (
          <>
            <TabsContent value="promo-codes">
              {promoCodesLoading ? (
                <div className="text-center text-muted-foreground">Loading promo codes...</div>
              ) : promoCodesError ? (
                <div className="text-center text-destructive">Failed to load promo codes. Please try again.</div>
              ) : promoCodes && promoCodes.length > 0 ? (
                <div className="space-y-2">
                  {promoCodes.map((code) => (
                    <Card key={code.id} className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-mono font-medium" data-testid={`text-promo-code-${code.id}`}>{code.code}</p>
                          <p className="text-sm text-muted-foreground">
                            Revenue Share: {code.revenueSharePercent}%
                          </p>
                        </div>
                        <Badge variant={code.isActive ? "default" : "secondary"}>
                          {code.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted-foreground">No promo codes found</div>
              )}
            </TabsContent>

            <TabsContent value="transactions">
              {transactionsLoading ? (
                <div className="text-center text-muted-foreground">Loading transactions...</div>
              ) : transactionsError ? (
                <div className="text-center text-destructive">Failed to load transactions. Please try again.</div>
              ) : transactions && transactions.length > 0 ? (
                <div className="space-y-2">
                  {transactions.map((txn) => (
                    <Card key={txn.id} className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">${(txn.amount / 100).toFixed(2)}</p>
                          <p className="text-sm text-muted-foreground">
                            Revenue Share: ${(txn.revenueShareAmount / 100).toFixed(2)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(txn.transactionDate).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge variant={txn.paymentStatus === 'completed' ? 'default' : 'secondary'}>
                          {txn.paymentStatus}
                        </Badge>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted-foreground">No transactions found</div>
              )}
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  );
}

function ProspectOutreachSection({ categories }: { categories: Category[] }) {
  const { toast } = useToast();
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [notesDialogOpen, setNotesDialogOpen] = useState(false);
  const [activitiesDrawerOpen, setActivitiesDrawerOpen] = useState(false);
  const [selectedProspect, setSelectedProspect] = useState<ProspectBusinessWithCategory | null>(null);
  const [drawerProspectId, setDrawerProspectId] = useState<string | null>(null);
  const [prospectNotes, setProspectNotes] = useState("");

  const filters = {
    ...(categoryFilter !== "all" && { categoryId: categoryFilter }),
    ...(statusFilter !== "all" && { outreachStatus: statusFilter }),
  };

  const { data: prospects = [], isLoading: prospectsLoading } = useQuery<ProspectBusinessWithCategory[]>({
    queryKey: ["/api/admin/prospects", filters],
  });

  // Find the prospect for the drawer using the ID
  const drawerProspect = prospects.find(p => p.id === drawerProspectId) || null;
  
  // Debug logging for drawer state
  useEffect(() => {
    if (activitiesDrawerOpen && drawerProspectId) {
      console.log('[DRAWER DEBUG]', {
        drawerProspectId,
        drawerProspect: drawerProspect ? { id: drawerProspect.id, name: drawerProspect.businessName } : null,
        prospectsCount: prospects.length,
        prospectsLoading,
      });
    }
  }, [activitiesDrawerOpen, drawerProspectId, drawerProspect, prospects.length, prospectsLoading]);

  const { data: prospectActivities = [], isLoading: activitiesLoading, error: activitiesError } = useQuery<ActivityWithCategory[]>({
    queryKey: ["/api/admin/prospects", drawerProspectId, "activities"],
    queryFn: async () => {
      if (!drawerProspectId) return [];
      const response = await apiRequest("GET", `/api/admin/prospects/${drawerProspectId}/activities`);
      const data = await response.json();
      return data as ActivityWithCategory[];
    },
    enabled: !!drawerProspectId && activitiesDrawerOpen,
    retry: 1,
  });

  const updateProspectMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return await apiRequest("PATCH", `/api/admin/prospects/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/prospects"] });
      toast({ title: "Success", description: "Prospect updated" });
      setNotesDialogOpen(false);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to update prospect", variant: "destructive" });
    },
  });

  const handleStatusChange = (prospectId: string, newStatus: string) => {
    updateProspectMutation.mutate({ id: prospectId, data: { outreachStatus: newStatus } });
  };

  const handleSaveNotes = () => {
    if (!selectedProspect) return;
    updateProspectMutation.mutate({ id: selectedProspect.id, data: { notes: prospectNotes } });
  };

  const openNotesDialog = (prospect: ProspectBusinessWithCategory) => {
    setSelectedProspect(prospect);
    setProspectNotes(prospect.notes || "");
    setNotesDialogOpen(true);
  };

  const openActivitiesDrawer = (prospect: ProspectBusinessWithCategory) => {
    setDrawerProspectId(prospect.id);
    setActivitiesDrawerOpen(true);
  };

  const batchFixPhotosMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/admin/prospects/batch-fix-photos", {});
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/prospects"] });
      toast({
        title: "Batch Photo Fix Complete",
        description: `✅ ${data.success} updated, ⚠️ ${data.skipped} skipped, ❌ ${data.failed} failed`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Batch Fix Failed",
        description: error.message || "Failed to run batch photo fix",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="mb-12" id="prospect-outreach-section">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-6 h-6" />
          <h2 className="font-serif text-2xl font-semibold">Prospect Outreach</h2>
          <Badge variant="secondary">{prospects.length} Businesses</Badge>
        </div>
        <Button
          variant="outline"
          onClick={() => batchFixPhotosMutation.mutate()}
          disabled={batchFixPhotosMutation.isPending}
          data-testid="button-batch-fix-photos"
        >
          {batchFixPhotosMutation.isPending ? (
            <>Updating Photos...</>
          ) : (
            <>🔧 Fix All Photos</>
          )}
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="flex-1 min-w-[200px]">
          <Label>Category</Label>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger data-testid="select-prospect-category">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <Label>Outreach Status</Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger data-testid="select-prospect-status">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="not_contacted">Not Contacted</SelectItem>
              <SelectItem value="contacted">Contacted</SelectItem>
              <SelectItem value="interested">Interested</SelectItem>
              <SelectItem value="declined">Declined</SelectItem>
              <SelectItem value="converted">Converted</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end">
          <Button
            variant="outline"
            onClick={() => {
              setCategoryFilter("all");
              setStatusFilter("all");
            }}
            data-testid="button-reset-prospect-filters"
          >
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Table */}
      <Card>
        <div className="h-[600px] w-full overflow-x-auto overflow-y-auto">
          <div className="min-w-[900px]">
            {prospectsLoading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex gap-4">
                  <Skeleton className="h-12 w-full" />
                </div>
              ))}
            </div>
          ) : prospects.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <Building2 className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p>No prospects found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Business</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Activities</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {prospects.map((prospect) => (
                  <TableRow key={prospect.id} data-testid={`row-prospect-${prospect.id}`}>
                    <TableCell>
                      <div>
                        <div className="font-medium" data-testid={`text-prospect-name-${prospect.id}`}>
                          {prospect.businessName}
                        </div>
                        {prospect.address && (
                          <div className="text-xs text-muted-foreground">{prospect.address}</div>
                        )}
                        {prospect.website && (
                          <a
                            href={prospect.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary hover:underline"
                          >
                            {prospect.website}
                          </a>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {prospect.category ? (
                        <Badge variant="outline">{prospect.category.name}</Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">N/A</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm space-y-1">
                        {prospect.contactEmail && (
                          <div className="flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            <a href={`mailto:${prospect.contactEmail}`} className="hover:underline">
                              {prospect.contactEmail}
                            </a>
                          </div>
                        )}
                        {prospect.contactPhone && <div className="text-muted-foreground">{prospect.contactPhone}</div>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-2">
                        <Select
                          value={prospect.outreachStatus || "not_contacted"}
                          onValueChange={(value) => handleStatusChange(prospect.id, value)}
                          disabled={updateProspectMutation.isPending}
                        >
                          <SelectTrigger
                            className="w-[140px]"
                            data-testid={`select-status-${prospect.id}`}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="not_contacted">Not Contacted</SelectItem>
                            <SelectItem value="contacted">Contacted</SelectItem>
                            <SelectItem value="interested">Interested</SelectItem>
                            <SelectItem value="declined">Declined</SelectItem>
                            <SelectItem value="converted">Converted</SelectItem>
                          </SelectContent>
                        </Select>
                        {prospect.claimStatus === 'pending_verification' && (
                          <Badge variant="secondary" className="w-fit">
                            Claim Pending
                          </Badge>
                        )}
                        {prospect.claimStatus === 'verified' && (
                          <Badge variant="default" className="w-fit">
                            Self-Claimed
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openActivitiesDrawer(prospect)}
                        data-testid={`button-view-activities-${prospect.id}`}
                      >
                        View Activities
                      </Button>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {prospect.businessName && prospect.address && (
                          <FetchPlacesPhotoButton
                            businessName={prospect.businessName}
                            address={prospect.address}
                            onPhotoSelected={async (photoUrl) => {
                              try {
                                console.log('📤 Sending PATCH request to update prospect image:', { 
                                  prospectId: prospect.id, 
                                  photoUrl,
                                  photoUrlLength: photoUrl.length 
                                });
                                const response = await apiRequest("PATCH", `/api/admin/prospects/${prospect.id}`, {
                                  imageUrl: photoUrl
                                });
                                console.log('✅ PATCH response status:', response.status);
                                const data = await response.json();
                                console.log('✅ PATCH response data:', data);
                                await queryClient.refetchQueries({ queryKey: ["/api/admin/prospects"] });
                                toast({
                                  title: "Success",
                                  description: "Prospect image updated successfully"
                                });
                              } catch (error) {
                                console.error('❌ Full error object:', error);
                                console.error('❌ Error name:', error instanceof Error ? error.name : 'unknown');
                                console.error('❌ Error message:', error instanceof Error ? error.message : error);
                                
                                let errorMessage = "Failed to update prospect business";
                                let errorTitle = "Update Failed";
                                
                                if (error instanceof Error) {
                                  if (error.message.includes("Unauthorized") || error.message.includes("401")) {
                                    errorTitle = "Session Expired";
                                    errorMessage = "Please log out and log back in, then try again";
                                  } else {
                                    errorMessage = error.message;
                                  }
                                }
                                
                                toast({
                                  title: errorTitle,
                                  description: errorMessage,
                                  variant: "destructive"
                                });
                              }
                            }}
                            size="sm"
                            variant="outline"
                          />
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openNotesDialog(prospect)}
                          data-testid={`button-edit-notes-${prospect.id}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            )}
          </div>
        </div>
      </Card>

      {/* Notes Dialog */}
      <Dialog open={notesDialogOpen} onOpenChange={setNotesDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Notes - {selectedProspect?.businessName}</DialogTitle>
            <DialogDescription>
              Add outreach notes, follow-up reminders, or conversation summaries
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Notes</Label>
              <Textarea
                value={prospectNotes}
                onChange={(e) => setProspectNotes(e.target.value)}
                placeholder="Enter notes about outreach efforts, conversations, next steps..."
                rows={6}
                data-testid="textarea-prospect-notes"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setNotesDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleSaveNotes}
                disabled={updateProspectMutation.isPending}
                data-testid="button-save-prospect-notes"
              >
                Save Notes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Activities Drawer */}
      <Drawer open={activitiesDrawerOpen} onOpenChange={(open) => {
        setActivitiesDrawerOpen(open);
        if (!open) setDrawerProspectId(null);
      }}>
        <DrawerContent className="bg-background">
          <DrawerHeader>
            <DrawerTitle>Activities - {drawerProspect?.businessName || "Loading..."}</DrawerTitle>
            <DrawerDescription>
              Pending activities linked to this prospect business
            </DrawerDescription>
          </DrawerHeader>
          <div className="flex-1 overflow-y-auto max-h-[400px] p-4">
            {prospectsLoading ? (
              <div className="space-y-4">
                <p className="text-center text-muted-foreground">Loading prospect data...</p>
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : !drawerProspect ? (
              <div className="text-center text-muted-foreground py-12">
                <p>No prospect found</p>
                <p className="text-sm mt-2">This prospect may have been filtered or deleted</p>
              </div>
            ) : activitiesLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : activitiesError ? (
              <div className="text-center py-12">
                <X className="w-12 h-12 mx-auto mb-4 text-destructive" />
                <p className="font-medium text-lg mb-2">Failed to load activities</p>
                <p className="text-sm text-muted-foreground mb-4">
                  {activitiesError instanceof Error ? activitiesError.message : 'An error occurred'}
                </p>
                <div className="flex gap-2 justify-center">
                  <Button 
                    variant="outline" 
                    onClick={() => window.location.reload()}
                    data-testid="button-reload-page"
                  >
                    Reload Page
                  </Button>
                  <Button 
                    onClick={() => window.location.href = "/api/login"}
                    data-testid="button-login"
                  >
                    Log In Again
                  </Button>
                </div>
              </div>
            ) : !Array.isArray(prospectActivities) ? (
              <div className="text-center py-12">
                <X className="w-12 h-12 mx-auto mb-4 text-destructive" />
                <p className="font-medium text-lg mb-2">Invalid data received</p>
                <p className="text-sm text-muted-foreground mb-4">
                  The activities data is not in the expected format. This may indicate a session issue.
                </p>
                <div className="flex gap-2 justify-center">
                  <Button 
                    variant="outline" 
                    onClick={() => window.location.reload()}
                    data-testid="button-reload-invalid-data"
                  >
                    Reload Page
                  </Button>
                  <Button 
                    onClick={() => window.location.href = "/api/login"}
                    data-testid="button-login-invalid-data"
                  >
                    Log In Again
                  </Button>
                </div>
              </div>
            ) : prospectActivities.length === 0 ? (
              <div className="text-center text-muted-foreground py-12">
                <Package className="w-12 h-12 mx-auto mb-2 opacity-30" />
                <p>No activities linked to this prospect</p>
              </div>
            ) : (
              <div 
                className="overflow-x-auto pb-4 -mx-4 px-4"
                style={{ touchAction: 'pan-x' }}
              >
                <div className="flex gap-4">
                  {prospectActivities.map((activity) => (
                    <Card key={activity.id} className="p-4 min-w-[300px] max-w-[300px] flex-shrink-0">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-medium">{activity.title}</div>
                          <div className="text-sm text-muted-foreground mt-1">
                            {activity.category ? activity.category.name : 'Unknown category'} • {activity.location}
                          </div>
                          <div className="flex gap-2 mt-2">
                            <Badge variant={activity.status === "pending" ? "secondary" : "default"}>
                              {activity.status}
                            </Badge>
                            {activity.priceRange && (
                              <Badge variant="outline">{activity.priceRange}</Badge>
                            )}
                            {!activity.category && (
                              <Badge variant="destructive" data-testid="badge-missing-category">Missing category</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DrawerFooter>
            <DrawerClose asChild>
              <Button variant="outline" data-testid="button-close-activities-drawer">Close</Button>
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}

export default function Admin() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [activityDialogOpen, setActivityDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<ActivityWithCategory | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingActivity, setDeletingActivity] = useState<string | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<string | null>(null);
  const [deletingSuggestion, setDeletingSuggestion] = useState<string | null>(null);
  const [partnershipTierDialogOpen, setPartnershipTierDialogOpen] = useState(false);
  const [editingPartnershipTier, setEditingPartnershipTier] = useState<PartnershipTier | null>(null);
  const [deletingPartnershipTier, setDeletingPartnershipTier] = useState<string | null>(null);
  const [packageDialogOpen, setPackageDialogOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState<DatePackage | null>(null);
  const [deletingPackage, setDeletingPackage] = useState<string | null>(null);
  const [expandedPartner, setExpandedPartner] = useState<string | null>(null);
  const [editingPartnerBusiness, setEditingPartnerBusiness] = useState<BusinessEntity | null>(null);

  // Search state for filtering
  const [activitySearch, setActivitySearch] = useState("");
  const [packageSearch, setPackageSearch] = useState("");
  const [memberSearch, setMemberSearch] = useState("");
  const [activityCategoryFilter, setActivityCategoryFilter] = useState<string>("all");

  // Redirect if not authenticated or not admin
  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !user?.isAdmin)) {
      toast({
        title: "Unauthorized",
        description: "You need admin access to view this page.",
        variant: "destructive",
      });
      setTimeout(() => {
        setLocation("/");
      }, 500);
    }
  }, [isAuthenticated, user, authLoading, toast, setLocation]);

  // Fetch data
  const { data: categories = [], isLoading: categoriesLoading, error: categoriesError } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  // Fetch activities with large limit for admin (no pagination needed for admin)
  const { data: activitiesData, isLoading: activitiesLoading, error: activitiesError } = useQuery<{activities: ActivityWithCategory[], total: number}>({
    queryKey: ["/api/activities", { offset: 0, limit: 5000 }],
  });
  const activities = activitiesData?.activities || [];

  const { data: suggestions = [], isLoading: suggestionsLoading, error: suggestionsError } = useQuery<SuggestionWithUser[]>({
    queryKey: ["/api/admin/suggestions"],
  });

  const { data: users = [], isLoading: usersLoading } = useQuery<UserWithStats[]>({
    queryKey: ["/api/admin/users"],
  });

  const { data: partnerContacts = [], isLoading: partnersLoading } = useQuery<PartnerContactWithUser[]>({
    queryKey: ["/api/admin/partners"],
  });

  const { data: partnershipTiers = [], isLoading: tiersLoading } = useQuery<PartnershipTier[]>({
    queryKey: ["/api/admin/partner-tiers"],
  });

  // Fetch business entities to match with partner contacts
  const { data: businessEntities = [] } = useQuery<BusinessEntity[]>({
    queryKey: ["/api/admin/business-entities"],
  });

  // Fetch packages
  const { data: datePackages = [], isLoading: packagesLoading } = useQuery<DatePackage[]>({
    queryKey: ["/api/admin/packages"],
  });

  // Fetch pending activities for approval
  const { data: pendingActivities = [], isLoading: pendingLoading } = useQuery<ActivityWithCategory[]>({
    queryKey: ["/api/activities/admin/pending"],
  });

  // Activity form state
  const [activityForm, setActivityForm] = useState({
    title: "",
    description: "",
    categoryId: "",
    street: "",
    city: "",
    state: "",
    zipCode: "",
    location: "", // Legacy field, auto-computed from structured fields
    website: "",
    latitude: undefined as number | undefined,
    longitude: undefined as number | undefined,
    imageUrl: "",
    imageUrls: [] as string[],
    priceRange: "",
    timeOfDay: "",
    duration: "",
    isPaid: false,
    price: undefined as number | undefined,
    businessEntityId: undefined as string | undefined,
    revenueSharePercent: undefined as number | undefined,
    featured: false,
    featuredUntil: undefined as string | undefined,
  });

  // Category form state
  const [categoryForm, setCategoryForm] = useState({
    name: "",
    description: "",
    icon: "",
  });

  // Partnership Tier form state
  const [partnershipTierForm, setPartnershipTierForm] = useState({
    name: "",
    slug: "",
    headline: "",
    priceType: "flat" as "flat" | "custom" | "rev_share",
    priceAmount: undefined as number | undefined,
    billingPeriod: "month" as "month" | "year" | null,
    badgeLabel: "",
    description: "",
    features: [] as string[],
    isFeatured: false,
    isActive: true,
    sortOrder: 0,
  });

  const [newFeature, setNewFeature] = useState("");

  // Package form state
  const [packageForm, setPackageForm] = useState({
    name: "",
    description: "",
    price: undefined as number | undefined,
    businessEntityId: undefined as string | undefined,
    revenueSharePercent: undefined as number | undefined,
    imageUrl: "",
    imageUrls: [] as string[],
    activityIds: [] as string[],
    isActive: true,
    featured: false,
    featuredUntil: undefined as string | undefined,
  });

  const [selectedActivities, setSelectedActivities] = useState<Set<string>>(new Set());

  // Reset activity form
  const resetActivityForm = () => {
    setActivityForm({
      title: "",
      description: "",
      categoryId: "",
      street: "",
      city: "",
      state: "",
      zipCode: "",
      location: "",
      website: "",
      latitude: undefined,
      longitude: undefined,
      imageUrl: "",
      imageUrls: [],
      priceRange: "",
      timeOfDay: "",
      duration: "",
      isPaid: false,
      price: undefined,
      businessEntityId: undefined,
      revenueSharePercent: undefined,
      featured: false,
      featuredUntil: undefined,
    });
    setEditingActivity(null);
  };

  // Reset category form
  const resetCategoryForm = () => {
    setCategoryForm({
      name: "",
      description: "",
      icon: "",
    });
    setEditingCategory(null);
  };

  // Reset partnership tier form
  const resetPartnershipTierForm = () => {
    setPartnershipTierForm({
      name: "",
      slug: "",
      headline: "",
      priceType: "flat",
      priceAmount: undefined,
      billingPeriod: "month",
      badgeLabel: "",
      description: "",
      features: [],
      isFeatured: false,
      isActive: true,
      sortOrder: 0,
    });
    setEditingPartnershipTier(null);
    setNewFeature("");
  };

  // Reset package form
  const resetPackageForm = () => {
    setPackageForm({
      name: "",
      description: "",
      price: undefined,
      businessEntityId: undefined,
      revenueSharePercent: undefined,
      imageUrl: "",
      imageUrls: [],
      activityIds: [],
      isActive: true,
      featured: false,
      featuredUntil: undefined,
    });
    setSelectedActivities(new Set());
    setEditingPackage(null);
  };

  // Activity mutations
  const createActivityMutation = useMutation({
    mutationFn: async (data: InsertActivity) => {
      await apiRequest("POST", "/api/admin/activities", data);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/activities"] });
      toast({ title: "Success", description: "Activity created successfully" });
      setActivityDialogOpen(false);
      resetActivityForm();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to create activity", variant: "destructive" });
    },
  });

  const updateActivityMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: InsertActivity }) => {
      await apiRequest("PATCH", `/api/admin/activities/${id}`, data);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/activities"] });
      toast({ title: "Success", description: "Activity updated successfully" });
      setActivityDialogOpen(false);
      resetActivityForm();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to update activity", variant: "destructive" });
    },
  });

  const deleteActivityMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/activities/${id}`);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/activities"] });
      toast({ title: "Success", description: "Activity deleted successfully" });
      setDeleteDialogOpen(false);
      setDeletingActivity(null);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to delete activity", variant: "destructive" });
    },
  });

  const toggleFeaturedMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("POST", `/api/admin/activities/${id}/toggle-featured`, {});
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ 
        predicate: ({ queryKey }) => 
          typeof queryKey[0] === 'string' && queryKey[0].startsWith('/api/activities')
      });
      toast({ title: "Success", description: "Featured status updated successfully" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to update featured status", variant: "destructive" });
    },
  });

  // Category mutations
  const createCategoryMutation = useMutation({
    mutationFn: async (data: InsertCategory) => {
      await apiRequest("POST", "/api/admin/categories", data);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Success", description: "Category created successfully" });
      setCategoryDialogOpen(false);
      resetCategoryForm();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to create category", variant: "destructive" });
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: InsertCategory }) => {
      await apiRequest("PATCH", `/api/admin/categories/${id}`, data);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Success", description: "Category updated successfully" });
      setCategoryDialogOpen(false);
      resetCategoryForm();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to update category", variant: "destructive" });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/categories/${id}`);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Success", description: "Category deleted successfully" });
      setDeleteDialogOpen(false);
      setDeletingCategory(null);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to delete category", variant: "destructive" });
    },
  });

  // Suggestion mutations
  const updateSuggestionStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await apiRequest("PATCH", `/api/admin/suggestions/${id}`, { status });
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/suggestions"] });
      toast({ title: "Success", description: "Suggestion status updated" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to update suggestion", variant: "destructive" });
    },
  });

  const deleteSuggestionMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/suggestions/${id}`);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/suggestions"] });
      toast({ title: "Success", description: "Suggestion deleted successfully" });
      setDeleteDialogOpen(false);
      setDeletingSuggestion(null);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to delete suggestion", variant: "destructive" });
    },
  });

  // Partner mutations
  const approvePartnerMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("POST", `/api/admin/partners/${id}/approve`);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/partners"] });
      toast({ title: "Success", description: "Partner approved! Business account created." });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to approve partner", variant: "destructive" });
    },
  });

  const rejectPartnerMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("POST", `/api/admin/partners/${id}/reject`);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/partners"] });
      toast({ title: "Success", description: "Partner rejected" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to reject partner", variant: "destructive" });
    },
  });

  const resendPartnerEmailMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("POST", `/api/admin/partners/${id}/resend-email`);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Approval email sent successfully" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to send email", variant: "destructive" });
    },
  });

  const updatePartnerBusinessMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<BusinessEntity> }) => {
      return await apiRequest("PATCH", `/api/admin/partners/${id}/business`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/partners"] });
      toast({ title: "Success", description: "Business profile updated" });
      setEditingPartnerBusiness(null);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to update business profile", variant: "destructive" });
    },
  });

  const deletePartnerMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/partners/${id}`);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/partners"] });
      toast({ title: "Success", description: "Partner contact deleted" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to delete partner contact", variant: "destructive" });
    },
  });

  // Activity approval mutations
  const approveActivityMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("POST", `/api/activities/admin/${id}/approve`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/activities/admin/pending"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/activities"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/admin/activities"] });
      toast({ title: "Success", description: "Activity approved and published" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to approve activity", variant: "destructive" });
    },
  });

  const rejectActivityMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("POST", `/api/activities/admin/${id}/reject`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/activities/admin/pending"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/admin/activities"] });
      toast({ title: "Success", description: "Activity rejected" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to reject activity", variant: "destructive" });
    },
  });

  // Partnership Tier mutations
  const createPartnershipTierMutation = useMutation({
    mutationFn: async (data: InsertPartnershipTier) => {
      await apiRequest("POST", "/api/admin/partner-tiers", data);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/partner-tiers"] });
      await queryClient.refetchQueries({ queryKey: ["/api/partner-tiers"] });
      toast({ title: "Success", description: "Partnership tier created successfully" });
      setPartnershipTierDialogOpen(false);
      resetPartnershipTierForm();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to create partnership tier", variant: "destructive" });
    },
  });

  const updatePartnershipTierMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertPartnershipTier> }) => {
      await apiRequest("PATCH", `/api/admin/partner-tiers/${id}`, data);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/partner-tiers"] });
      await queryClient.refetchQueries({ queryKey: ["/api/partner-tiers"] });
      toast({ title: "Success", description: "Partnership tier updated successfully" });
      setPartnershipTierDialogOpen(false);
      resetPartnershipTierForm();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to update partnership tier", variant: "destructive" });
    },
  });

  const deletePartnershipTierMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/partner-tiers/${id}`);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/partner-tiers"] });
      await queryClient.refetchQueries({ queryKey: ["/api/partner-tiers"] });
      toast({ title: "Success", description: "Partnership tier deleted successfully" });
      setDeleteDialogOpen(false);
      setDeletingPartnershipTier(null);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Error", description: "Failed to delete partnership tier", variant: "destructive" });
    },
  });

  // Package mutations
  const createPackageMutation = useMutation({
    mutationFn: async (data: InsertPackage) => {
      await apiRequest("POST", "/api/admin/packages", data);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/packages"] });
      await queryClient.refetchQueries({ queryKey: ["/api/packages"] });
      toast({ title: "Success", description: "Package created successfully" });
      setPackageDialogOpen(false);
      resetPackageForm();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to create package",
        variant: "destructive",
      });
    },
  });

  const updatePackageMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: InsertPackage }) => {
      await apiRequest("PATCH", `/api/admin/packages/${id}`, data);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/packages"] });
      await queryClient.refetchQueries({ queryKey: ["/api/packages"] });
      toast({ title: "Success", description: "Package updated successfully" });
      setPackageDialogOpen(false);
      resetPackageForm();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to update package",
        variant: "destructive",
      });
    },
  });

  const deletePackageMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/packages/${id}`);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/packages"] });
      await queryClient.refetchQueries({ queryKey: ["/api/packages"] });
      toast({ title: "Success", description: "Package deleted successfully" });
      setDeleteDialogOpen(false);
      setDeletingPackage(null);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to delete package",
        variant: "destructive",
      });
    },
  });

  // Seed database mutation (one-time use for empty production database)
  const seedDatabaseMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/admin/seed-database");
    },
    onSuccess: async (data: any) => {
      await queryClient.refetchQueries({ queryKey: ["/api/categories"] });
      await queryClient.refetchQueries({ queryKey: ["/api/activities"] });
      await queryClient.refetchQueries({ queryKey: ["/api/admin/partner-tiers"] });
      await queryClient.refetchQueries({ queryKey: ["/api/partner-tiers"] });
      
      const parts = [];
      if (data.stats.categoriesCreated > 0) parts.push(`${data.stats.categoriesCreated} categories`);
      if (data.stats.activitiesCreated > 0) parts.push(`${data.stats.activitiesCreated} activities`);
      if (data.stats.tiersCreated > 0) parts.push(`${data.stats.tiersCreated} partnership tiers`);
      
      toast({ 
        title: "Success!", 
        description: `Database seeded with ${parts.join(', ')}!`,
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ 
        title: "Error", 
        description: error.message || "Failed to seed database. It may already contain data.",
        variant: "destructive" 
      });
    },
  });

  // Update activity images with real Google Places photos
  const updateImagesMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/admin/update-activity-images");
    },
    onSuccess: async (data: any) => {
      await queryClient.refetchQueries({ queryKey: ["/api/activities"] });
      
      // Check if we have stats in the response
      if (data && data.stats) {
        toast({ 
          title: "Success!", 
          description: `Updated ${data.stats.updated || 0} of ${data.stats.total || 0} activity images with real Google Places photos`,
        });
      } else {
        toast({ 
          title: "Success!", 
          description: data.message || "Activity images updated",
        });
      }
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        return;
      }
      toast({ 
        title: "Error", 
        description: error.message || "Failed to update activity images. Make sure GOOGLE_PLACES_API_KEY is configured.",
        variant: "destructive" 
      });
    },
  });

  const handleActivitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Normalize website URL - add https:// if missing protocol
    let normalizedWebsite = activityForm.website;
    if (normalizedWebsite && normalizedWebsite.trim()) {
      normalizedWebsite = normalizedWebsite.trim();
      if (!normalizedWebsite.match(/^https?:\/\//i)) {
        normalizedWebsite = `https://${normalizedWebsite}`;
      }
    }
    
    // Convert featuredUntil string to ISO string if provided
    const data = {
      ...activityForm,
      website: normalizedWebsite,
      featuredUntil: activityForm.featuredUntil ? new Date(activityForm.featuredUntil).toISOString() : null,
    };
    
    if (editingActivity) {
      updateActivityMutation.mutate({ id: editingActivity.id, data });
    } else {
      createActivityMutation.mutate(data);
    }
  };

  const handleCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCategory) {
      updateCategoryMutation.mutate({ id: editingCategory.id, data: categoryForm });
    } else {
      createCategoryMutation.mutate(categoryForm);
    }
  };

  const handleEditActivity = (activity: ActivityWithCategory) => {
    setEditingActivity(activity);
    
    // Convert featuredUntil to local datetime-local string without timezone shift
    let featuredUntilLocal: string | undefined = undefined;
    if (activity.featuredUntil) {
      const date = new Date(activity.featuredUntil);
      // Get local timezone offset and adjust
      const offset = date.getTimezoneOffset() * 60000; // offset in milliseconds
      const localDate = new Date(date.getTime() - offset);
      featuredUntilLocal = localDate.toISOString().slice(0, 16);
    }
    
    setActivityForm({
      title: activity.title,
      description: activity.description,
      categoryId: activity.categoryId,
      street: activity.street || "",
      city: activity.city || "",
      state: activity.state || "",
      zipCode: activity.zipCode || "",
      location: activity.location,
      website: activity.website || "",
      latitude: activity.latitude ?? undefined,
      longitude: activity.longitude ?? undefined,
      imageUrl: activity.imageUrl || "",
      imageUrls: activity.imageUrls || [],
      priceRange: activity.priceRange || "",
      timeOfDay: activity.timeOfDay || "",
      duration: activity.duration || "",
      isPaid: activity.isPaid || false,
      price: activity.price ?? undefined,
      businessEntityId: activity.businessEntityId || undefined,
      revenueSharePercent: activity.revenueSharePercent || undefined,
      featured: activity.featured || false,
      featuredUntil: featuredUntilLocal,
    });
    setActivityDialogOpen(true);
  };

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category);
    setCategoryForm({
      name: category.name,
      description: category.description || "",
      icon: category.icon,
    });
    setCategoryDialogOpen(true);
  };

  const handleDeleteActivity = (id: string) => {
    setDeletingActivity(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteCategory = (id: string) => {
    setDeletingCategory(id);
    setDeleteDialogOpen(true);
  };

  // Partnership Tier handlers
  const handlePartnershipTierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = { ...partnershipTierForm };
    if (editingPartnershipTier) {
      updatePartnershipTierMutation.mutate({ id: editingPartnershipTier.id, data });
    } else {
      createPartnershipTierMutation.mutate(data as InsertPartnershipTier);
    }
  };

  const handleEditPartnershipTier = (tier: PartnershipTier) => {
    setEditingPartnershipTier(tier);
    setPartnershipTierForm({
      name: tier.name,
      slug: tier.slug,
      headline: tier.headline,
      priceType: tier.priceType as "flat" | "custom" | "rev_share",
      priceAmount: tier.priceAmount || undefined,
      billingPeriod: tier.billingPeriod as "month" | "year" | null,
      badgeLabel: tier.badgeLabel || "",
      description: tier.description,
      features: tier.features || [],
      isFeatured: tier.isFeatured,
      isActive: tier.isActive,
      sortOrder: tier.sortOrder,
    });
    setPartnershipTierDialogOpen(true);
  };

  // Package handlers
  const handlePackageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      ...packageForm,
      activityIds: Array.from(selectedActivities),
      price: packageForm.price ? Math.round(packageForm.price * 100) : 0,
      featuredUntil: packageForm.featuredUntil ? new Date(packageForm.featuredUntil).toISOString() : null,
    };
    if (editingPackage) {
      updatePackageMutation.mutate({ id: editingPackage.id, data });
    } else {
      createPackageMutation.mutate(data as InsertPackage);
    }
  };

  const handleEditPackage = (pkg: DatePackage) => {
    setEditingPackage(pkg);
    setPackageForm({
      name: pkg.name,
      description: pkg.description,
      price: pkg.price / 100,
      businessEntityId: pkg.businessEntityId || undefined,
      revenueSharePercent: pkg.revenueSharePercent || undefined,
      imageUrl: pkg.imageUrl || "",
      imageUrls: pkg.imageUrls || [],
      activityIds: pkg.activityIds,
      isActive: pkg.isActive,
      featured: pkg.featured,
      featuredUntil: pkg.featuredUntil ? new Date(pkg.featuredUntil).toISOString().slice(0, 16) : undefined,
    });
    setSelectedActivities(new Set(pkg.activityIds));
    setPackageDialogOpen(true);
  };

  const handleDeletePartnershipTier = (id: string) => {
    setDeletingPartnershipTier(id);
    setDeleteDialogOpen(true);
  };

  const handleReorderTier = async (id: string, direction: "up" | "down") => {
    const tierIndex = partnershipTiers.findIndex(t => t.id === id);
    if (tierIndex === -1) return;
    
    const newIndex = direction === "up" ? tierIndex - 1 : tierIndex + 1;
    if (newIndex < 0 || newIndex >= partnershipTiers.length) return;
    
    const currentTier = partnershipTiers[tierIndex];
    const swapTier = partnershipTiers[newIndex];
    
    await updatePartnershipTierMutation.mutateAsync({ 
      id: currentTier.id, 
      data: { sortOrder: swapTier.sortOrder } 
    });
    await updatePartnershipTierMutation.mutateAsync({ 
      id: swapTier.id, 
      data: { sortOrder: currentTier.sortOrder } 
    });
  };

  const confirmDelete = () => {
    if (deletingActivity) {
      deleteActivityMutation.mutate(deletingActivity);
    } else if (deletingCategory) {
      deleteCategoryMutation.mutate(deletingCategory);
    } else if (deletingSuggestion) {
      deleteSuggestionMutation.mutate(deletingSuggestion);
    } else if (deletingPartnershipTier) {
      deletePartnershipTierMutation.mutate(deletingPartnershipTier);
    } else if (deletingPackage) {
      deletePackageMutation.mutate(deletingPackage);
    }
  };

  const handleDeleteSuggestion = (id: string) => {
    setDeletingSuggestion(id);
    setDeleteDialogOpen(true);
  };

  const convertToProspectMutation = useMutation({
    mutationFn: async (suggestionId: string) => {
      return await apiRequest("POST", `/api/admin/suggestions/${suggestionId}/convert-to-prospect`, {});
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/suggestions"] });
      await queryClient.refetchQueries({ queryKey: ["/api/admin/prospects"] });
      toast({ title: "Success", description: "Suggestion converted to prospect business successfully!" });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to convert suggestion to prospect",
        variant: "destructive",
      });
    },
  });

  const handleConvertToProspect = (suggestion: SuggestionWithUser) => {
    if (!suggestion.website) {
      toast({
        title: "Website Required",
        description: "A website URL is required to convert this suggestion to a prospect business",
        variant: "destructive",
      });
      return;
    }
    convertToProspectMutation.mutate(suggestion.id);
  };

  // Show loading state while checking authentication
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
            <Skeleton className="h-6 w-32" />
          </div>
        </header>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-32 w-full mb-8" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  // Redirect if not authenticated or not admin (this will be handled by useEffect)
  if (!isAuthenticated || !user?.isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Unauthorized access</p>
          <p className="text-sm text-muted-foreground">Redirecting...</p>
        </div>
      </div>
    );
  }

  // Show loading state while fetching data
  if (categoriesLoading || activitiesLoading || suggestionsLoading || usersLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
            <Skeleton className="h-6 w-32" />
          </div>
        </header>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-32 w-full mb-8" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background sticky top-0 z-50">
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
              <span className="font-serif text-xl font-semibold">Admin Dashboard</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => setLocation("/admin/users")}
                data-testid="button-manage-users"
              >
                <User className="w-4 h-4 mr-2" />
                Users
              </Button>
              <Button
                variant="outline"
                onClick={() => setLocation("/admin/gifts")}
                data-testid="button-manage-gifts"
              >
                <Gift className="w-4 h-4 mr-2" />
                Gift Shop
              </Button>
              <Button
                variant="outline"
                onClick={() => setLocation("/admin/payouts")}
                data-testid="button-manage-payouts"
              >
                <DollarSign className="w-4 h-4 mr-2" />
                Payouts
              </Button>
              <Button
                variant="ghost"
                onClick={() => window.location.href = '/api/logout'}
                data-testid="button-logout"
              >
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Authentication Error Banner */}
      {(categoriesError || activitiesError || suggestionsError) && (
        <div className="bg-destructive/10 border-b border-destructive">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-start gap-3">
              <X className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="font-semibold text-destructive mb-1">Session Expired or Not Authenticated</h3>
                <p className="text-sm text-destructive/90 mb-3">
                  Your session has expired or you're not properly logged in. Please sign out and log back in to continue.
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => window.location.href = '/api/logout'}
                    data-testid="button-reauth"
                  >
                    Sign Out & Log Back In
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.location.reload()}
                    data-testid="button-reload-admin"
                  >
                    Reload Page
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Database Diagnostic */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <DatabaseDiagnostic />
      </div>

      {/* Section Navigation */}
      <div className="border-b border-border bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex gap-2 py-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => document.getElementById('categories-section')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Categories
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => document.getElementById('partner-pipeline-section')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Partner Pipeline
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => document.getElementById('prospect-outreach-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="bg-primary/10 hover:bg-primary/20"
              >
                <Lightbulb className="w-4 h-4 mr-2" />
                Prospect Outreach
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => document.getElementById('packages-section')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Packages
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => document.getElementById('members-section')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Members
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => document.getElementById('content-import-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="bg-yellow-500/10 hover:bg-yellow-500/20"
              >
                <Database className="w-4 h-4 mr-2" />
                Content Import
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => document.getElementById('settings-section')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Settings
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => seedDatabaseMutation.mutate()}
                disabled={seedDatabaseMutation.isPending}
                data-testid="button-seed-database-manual"
              >
                {seedDatabaseMutation.isPending ? "Seeding..." : "🌱 Seed Database"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => updateImagesMutation.mutate()}
                disabled={updateImagesMutation.isPending}
                data-testid="button-update-images"
              >
                {updateImagesMutation.isPending ? "Updating..." : "📸 Update Images"}
              </Button>
            </div>
          </ScrollArea>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Seed Database Alert (only shown when database is empty) */}
        {categories.length === 0 && activities.length === 0 && (
          <Card className="p-6 mb-8 border-primary/20 bg-primary/5">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-4 justify-between">
              <div className="flex-1">
                <h3 className="font-serif text-lg font-semibold mb-2">Database is Empty</h3>
                <p className="text-sm text-muted-foreground mb-2">
                  Your production database doesn't have any categories or activities yet. 
                  Click the button below to populate it with the complete dataset.
                </p>
                <p className="text-xs text-muted-foreground">
                  This will create 6 categories, 60 geocoded activities, partnership tiers, and prospect businesses. You can edit or delete them later.
                </p>
              </div>
              <Button
                onClick={() => seedDatabaseMutation.mutate()}
                disabled={seedDatabaseMutation.isPending}
                size="lg"
                data-testid="button-seed-database"
              >
                {seedDatabaseMutation.isPending ? "Seeding..." : "🌱 Seed Database"}
              </Button>
            </div>
          </Card>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="p-6">
            <div className="text-3xl font-bold mb-1">{activities.length}</div>
            <div className="text-sm text-muted-foreground">Total Activities</div>
          </Card>
          <Card className="p-6">
            <div className="text-3xl font-bold mb-1">{categories.length}</div>
            <div className="text-sm text-muted-foreground">Categories</div>
          </Card>
          <Card className="p-6">
            <div className="text-3xl font-bold mb-1">{suggestions.filter(s => s.status === 'pending').length}</div>
            <div className="text-sm text-muted-foreground">Pending Suggestions</div>
          </Card>
          <Card className="p-6">
            <div className="text-3xl font-bold mb-1">
              {activities.filter(a => new Date(a.createdAt!).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000).length}
            </div>
            <div className="text-sm text-muted-foreground">New This Week</div>
          </Card>
        </div>

        {/* AI Insights Section */}
        <AIInsights className="mb-8" />

        {/* Categories Section */}
        <div className="mb-12" id="categories-section">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-2xl font-semibold">Categories</h2>
            <Dialog open={categoryDialogOpen} onOpenChange={(open) => {
              setCategoryDialogOpen(open);
              if (!open) resetCategoryForm();
            }}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-category">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Category
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingCategory ? "Edit Category" : "Create Category"}</DialogTitle>
                  <DialogDescription>
                    {editingCategory ? "Update the category details" : "Add a new category for date night ideas"}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCategorySubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="category-name">Name</Label>
                    <Input
                      id="category-name"
                      value={categoryForm.name}
                      onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                      required
                      data-testid="input-category-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="category-description">Description</Label>
                    <Textarea
                      id="category-description"
                      value={categoryForm.description}
                      onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                      data-testid="input-category-description"
                    />
                  </div>
                  <div>
                    <Label htmlFor="category-icon">Icon Name (from lucide-react)</Label>
                    <Input
                      id="category-icon"
                      value={categoryForm.icon}
                      onChange={(e) => setCategoryForm({ ...categoryForm, icon: e.target.value })}
                      placeholder="e.g., Heart, MapPin, Sparkles"
                      required
                      data-testid="input-category-icon"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setCategoryDialogOpen(false);
                        resetCategoryForm();
                      }}
                      data-testid="button-cancel-category"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createCategoryMutation.isPending || updateCategoryMutation.isPending}
                      data-testid="button-save-category"
                    >
                      {editingCategory ? "Update" : "Create"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="overflow-y-auto pr-2" style={{ maxHeight: '600px' }}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((category) => (
              <Card key={category.id} className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <Badge variant="secondary">{category.name}</Badge>
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleEditCategory(category)}
                      data-testid={`button-edit-category-${category.id}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDeleteCategory(category.id)}
                      data-testid={`button-delete-category-${category.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                {category.description && (
                  <p className="text-sm text-muted-foreground">{category.description}</p>
                )}
              </Card>
              ))}
            </div>
          </div>
        </div>

        {/* Partner Pipeline Section */}
        <div className="mb-12" id="partner-pipeline-section">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Building2 className="w-6 h-6" />
              <h2 className="font-serif text-2xl font-semibold">Partner Pipeline</h2>
            </div>
          </div>

          <div className="overflow-y-auto pr-2" style={{ maxHeight: '600px' }}>
            <div className="space-y-4">
              {partnerContacts.length === 0 ? (
              <Card className="p-8">
                <div className="text-center text-muted-foreground">
                  <Building2 className="w-12 h-12 mx-auto mb-2 opacity-30" />
                  <p>No partnership inquiries yet</p>
                </div>
              </Card>
            ) : (
              partnerContacts.map(contact => (
                <Collapsible
                  key={contact.id}
                  open={expandedPartner === contact.id}
                  onOpenChange={(open) => setExpandedPartner(open ? contact.id : null)}
                >
                  <Card className="p-4 sm:p-6" data-testid={`partner-${contact.id}`}>
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center flex-wrap gap-2 sm:gap-3 mb-2">
                          <h3 className="font-serif text-lg font-medium">{contact.businessName}</h3>
                          <Badge 
                            variant={
                              contact.status === 'pending' ? 'secondary' :
                              contact.status === 'approved' ? 'default' :
                              'outline'
                            }
                            data-testid={`badge-partner-status-${contact.id}`}
                          >
                            {contact.status}
                          </Badge>
                        </div>
                        
                        <div className="space-y-2 mb-3">
                          <div className="text-sm">
                            <span className="font-medium">Contact:</span> {contact.contactName}
                          </div>
                          <div className="text-sm break-all">
                            <span className="font-medium">Email:</span> {contact.email}
                          </div>
                          {contact.phone && (
                            <div className="text-sm">
                              <span className="font-medium">Phone:</span> {contact.phone}
                            </div>
                          )}
                          <div className="text-sm">
                            <span className="font-medium">Type:</span> {contact.businessType}
                          </div>
                          <div className="text-sm">
                            <span className="font-medium">Location:</span> {contact.location}
                          </div>
                          {contact.selectedTier && (
                            <div className="text-sm">
                              <span className="font-medium">Interested in:</span>{' '}
                              <Badge variant="outline" className="ml-1">{contact.selectedTier}</Badge>
                            </div>
                          )}
                          {contact.website && (
                            <div className="text-sm break-all">
                              <span className="font-medium">Website:</span>{' '}
                              <a href={contact.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                {contact.website}
                              </a>
                            </div>
                          )}
                        </div>
                        
                        {contact.message && (
                          <p className="text-sm text-muted-foreground mb-3 p-3 bg-muted/30 rounded-md break-words">
                            {contact.message}
                          </p>
                        )}
                        
                        <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                          {contact.createdAt && (
                            <span>{formatDistanceToNow(new Date(contact.createdAt), { addSuffix: true })}</span>
                          )}
                          {contact.user && (
                            <>
                              <span>•</span>
                              <span>Linked to: {contact.user.firstName} {contact.user.lastName}</span>
                            </>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex sm:flex-col gap-2 flex-shrink-0">
                        {contact.status === 'pending' && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => approvePartnerMutation.mutate(contact.id)}
                              disabled={approvePartnerMutation.isPending}
                              data-testid={`button-approve-partner-${contact.id}`}
                              className="bg-teal hover:bg-teal/90 whitespace-nowrap flex-1 sm:flex-initial"
                            >
                              <Check className="w-4 h-4 mr-1" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => rejectPartnerMutation.mutate(contact.id)}
                              disabled={rejectPartnerMutation.isPending}
                              data-testid={`button-reject-partner-${contact.id}`}
                              className="whitespace-nowrap flex-1 sm:flex-initial"
                            >
                              <X className="w-4 h-4 mr-1" />
                              Reject
                            </Button>
                          </>
                        )}
                        {contact.status === 'approved' && (
                          <>
                            <CollapsibleTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                data-testid={`button-view-partner-${contact.id}`}
                                className="whitespace-nowrap flex-1 sm:flex-initial"
                              >
                                <ChevronRight className={`w-4 h-4 mr-1 transition-transform ${expandedPartner === contact.id ? 'rotate-90' : ''}`} />
                                {expandedPartner === contact.id ? 'Hide' : 'View'} Details
                              </Button>
                            </CollapsibleTrigger>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => resendPartnerEmailMutation.mutate(contact.id)}
                              disabled={resendPartnerEmailMutation.isPending}
                              data-testid={`button-resend-email-${contact.id}`}
                              className="whitespace-nowrap flex-1 sm:flex-initial"
                            >
                              <Mail className="w-4 h-4 mr-1" />
                              Resend Email
                            </Button>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deletePartnerMutation.mutate(contact.id)}
                          disabled={deletePartnerMutation.isPending}
                          data-testid={`button-delete-partner-${contact.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    
                    {contact.status === 'approved' && (
                      <CollapsibleContent>
                        <PartnerDetailsSection partnerId={contact.id} isExpanded={expandedPartner === contact.id} />
                      </CollapsibleContent>
                    )}
                  </Card>
                </Collapsible>
              ))
              )}
            </div>
          </div>
        </div>

        {/* Prospect Outreach Section - Cincinnati Businesses */}
        <ProspectOutreachSection categories={categories} />

        {/* Date Night Packages Section */}
        <div className="mb-12" id="packages-section">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Package className="w-6 h-6" />
              <h2 className="font-serif text-2xl font-semibold">Date Night Packages</h2>
            </div>
            <Button
              onClick={() => {
                resetPackageForm();
                setPackageDialogOpen(true);
              }}
              data-testid="button-add-package"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Package
            </Button>
          </div>

          {/* Packages Search */}
          <div className="mb-4">
            <Input
              type="search"
              placeholder="Search packages by name..."
              value={packageSearch}
              onChange={(e) => setPackageSearch(e.target.value)}
              className="w-full"
              data-testid="input-search-packages"
            />
          </div>

          <div className="overflow-y-auto pr-2" style={{ maxHeight: '600px' }}>
            <div className="space-y-4">
              {packagesLoading ? (
                <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="p-6">
                    <Skeleton className="h-6 w-1/3 mb-4" />
                    <Skeleton className="h-4 w-full mb-2" />
                    <Skeleton className="h-4 w-2/3" />
                  </Card>
                ))}
              </div>
            ) : datePackages.length === 0 ? (
              <Card className="p-8">
                <div className="text-center text-muted-foreground">
                  <Package className="w-12 h-12 mx-auto mb-2 opacity-30" />
                  <p>No packages yet. Create one to get started.</p>
                </div>
              </Card>
            ) : datePackages.filter((pkg) => 
              packageSearch === "" || 
              pkg.name.toLowerCase().includes(packageSearch.toLowerCase())
            ).length === 0 && packageSearch ? (
              <Card className="p-8 text-center">
                <Package className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                <p className="text-muted-foreground">No packages match your search</p>
              </Card>
            ) : (
              datePackages.filter((pkg) => 
                packageSearch === "" || 
                pkg.name.toLowerCase().includes(packageSearch.toLowerCase())
              ).map((pkg) => (
                <Card key={pkg.id} className="p-6" data-testid={`package-${pkg.id}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <h3 className="font-serif text-lg font-medium">{pkg.name}</h3>
                        {pkg.featured && (
                          <Badge className="bg-primary/10 text-primary">
                            <Star className="w-3 h-3 mr-1" />
                            Featured
                          </Badge>
                        )}
                        {!pkg.isActive && (
                          <Badge variant="outline">Inactive</Badge>
                        )}
                      </div>
                      
                      <p className="text-sm text-muted-foreground mb-3">{pkg.description}</p>
                      
                      <div className="flex flex-wrap gap-4 text-sm">
                        <div>
                          <span className="font-medium">Price:</span> ${(pkg.price / 100).toFixed(2)}
                        </div>
                        <div>
                          <span className="font-medium">Activities:</span> {pkg.activityIds.length}
                        </div>
                        {pkg.imageUrls && pkg.imageUrls.length > 0 && (
                          <div>
                            <span className="font-medium">Images:</span> {pkg.imageUrls.length}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditPackage(pkg)}
                        data-testid={`button-edit-package-${pkg.id}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setDeletingPackage(pkg.id);
                          setDeleteDialogOpen(true);
                        }}
                        data-testid={`button-delete-package-${pkg.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
              )}
            </div>
          </div>
        </div>

        {/* Partnership Packages Section */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Building2 className="w-6 h-6" />
              <h2 className="font-serif text-2xl font-semibold">Partnership Tiers</h2>
            </div>
            <Button
              onClick={() => {
                resetPartnershipTierForm();
                setPartnershipTierDialogOpen(true);
              }}
              data-testid="button-add-partnership-tier"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Tier
            </Button>
          </div>

          <div className="overflow-y-auto pr-2" style={{ maxHeight: '600px' }}>
            <div className="space-y-4">
              {partnershipTiers.length === 0 ? (
              <Card className="p-8">
                <div className="text-center text-muted-foreground">
                  <Package className="w-12 h-12 mx-auto mb-2 opacity-30" />
                  <p>No partnership tiers yet. Add one to get started.</p>
                </div>
              </Card>
            ) : (
              partnershipTiers.map((tier, index) => (
                <Card key={tier.id} className="p-6" data-testid={`tier-${tier.id}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <h3 className="font-serif text-lg font-medium">{tier.name}</h3>
                        {tier.badgeLabel && (
                          <Badge variant="default">{tier.badgeLabel}</Badge>
                        )}
                        {!tier.isActive && (
                          <Badge variant="outline">Inactive</Badge>
                        )}
                        {tier.isFeatured && (
                          <Badge className="bg-primary/10 text-primary">Featured</Badge>
                        )}
                      </div>
                      
                      <div className="space-y-2 mb-3">
                        <div className="text-sm">
                          <span className="font-medium">Slug:</span> {tier.slug}
                        </div>
                        <div className="text-sm">
                          <span className="font-medium">Headline:</span> {tier.headline}
                        </div>
                        <div className="text-sm">
                          <span className="font-medium">Price:</span>{' '}
                          {tier.priceType === 'flat' 
                            ? `$${(tier.priceAmount! / 100).toFixed(0)}/${tier.billingPeriod}`
                            : tier.priceType === 'custom'
                            ? 'Custom Pricing'
                            : 'Revenue Share'}
                        </div>
                        <div className="text-sm">
                          <span className="font-medium">Features:</span> {tier.features.length} items
                        </div>
                        <div className="text-sm">
                          <span className="font-medium">Sort Order:</span> {tier.sortOrder}
                        </div>
                      </div>
                      
                      <p className="text-sm text-muted-foreground">
                        {tier.description}
                      </p>
                    </div>
                    
                    <div className="flex flex-col gap-2">
                      <div className="flex gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleReorderTier(tier.id, "up")}
                          disabled={index === 0}
                          data-testid={`button-move-up-${tier.id}`}
                        >
                          <ArrowUp className="w-4 h-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleReorderTier(tier.id, "down")}
                          disabled={index === partnershipTiers.length - 1}
                          data-testid={`button-move-down-${tier.id}`}
                        >
                          <ArrowDown className="w-4 h-4" />
                        </Button>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleEditPartnershipTier(tier)}
                        data-testid={`button-edit-tier-${tier.id}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDeletePartnershipTier(tier.id)}
                        data-testid={`button-delete-tier-${tier.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
              )}
            </div>
          </div>
        </div>

        {/* Partner Revenue Section */}
        {FEATURE_FLAGS.PROMO_CODES && (
          <div className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <DollarSign className="w-6 h-6" />
                <h2 className="font-serif text-2xl font-semibold">Partner Revenue Tracking</h2>
              </div>
            </div>

            {(() => {
            // Match partner contacts with their business entities by userId
            const approvedPartnersWithEntities = partnerContacts
              .filter(p => p.status === 'approved' && p.userId)
              .map(partner => {
                const businessEntity = businessEntities.find((entity: any) => entity.userId === partner.userId);
                return { partner, businessEntity };
              })
              .filter((item): item is { partner: typeof item.partner; businessEntity: NonNullable<typeof item.businessEntity> } => !!item.businessEntity);
            
            if (approvedPartnersWithEntities.length === 0) {
              return (
                <Card className="p-8">
                  <div className="text-center text-muted-foreground">
                    <DollarSign className="w-12 h-12 mx-auto mb-2 opacity-30" />
                    <p>No approved partners yet. Approve partners in the Partner Pipeline section above.</p>
                  </div>
                </Card>
              );
            }

            return (
              <div className="space-y-6">
                {approvedPartnersWithEntities.map(({ partner, businessEntity }) => {
                  const PromoCodeManager = () => {
                    const [isCreatingPromo, setIsCreatingPromo] = useState(false);
                    const [revenueSharePercent, setRevenueSharePercent] = useState(15);
                    const [customCode, setCustomCode] = useState('');

                    const { data: promoCodes = [], isLoading: promoCodesLoading } = useQuery({
                      queryKey: ['/api/admin/promo-codes', businessEntity.id],
                      enabled: !!businessEntity,
                      queryFn: async () => {
                        const response = await fetch(`/api/admin/promo-codes?businessEntityId=${businessEntity.id}`);
                        if (!response.ok) throw new Error('Failed to fetch promo codes');
                        return response.json();
                      }
                    });

                    const { data: transactions = [], isLoading: transactionsLoading } = useQuery({
                      queryKey: ['/api/admin/transactions', businessEntity.id],
                      enabled: !!businessEntity,
                      queryFn: async () => {
                        const response = await fetch(`/api/admin/transactions?businessEntityId=${businessEntity.id}`);
                        if (!response.ok) throw new Error('Failed to fetch transactions');
                        return response.json();
                      }
                    });

                    const createPromoCodeMutation = useMutation({
                      mutationFn: async (data: { businessEntityId: string; revenueSharePercent: number; customCode?: string }) => {
                        return await apiRequest('POST', '/api/admin/promo-codes', data);
                      },
                      onSuccess: () => {
                        queryClient.invalidateQueries({ queryKey: ['/api/admin/promo-codes', businessEntity.id] });
                        setIsCreatingPromo(false);
                        setCustomCode('');
                        setRevenueSharePercent(15);
                        toast({
                          title: "Success",
                          description: "Promo code created successfully",
                        });
                      },
                      onError: (error: any) => {
                        toast({
                          title: "Error",
                          description: error.message || "Failed to create promo code",
                          variant: "destructive",
                        });
                      },
                    });

                    const deactivatePromoCodeMutation = useMutation({
                      mutationFn: async (id: string) => {
                        return await apiRequest('PATCH', `/api/admin/promo-codes/${id}/deactivate`, {});
                      },
                      onSuccess: () => {
                        queryClient.invalidateQueries({ queryKey: ['/api/admin/promo-codes', businessEntity.id] });
                        toast({
                          title: "Success",
                          description: "Promo code deactivated",
                        });
                      },
                    });

                    const handleCreatePromoCode = () => {
                      createPromoCodeMutation.mutate({
                        businessEntityId: businessEntity.id,
                        revenueSharePercent,
                        customCode: customCode || undefined,
                      });
                    };

                    const copyToClipboard = (text: string) => {
                      navigator.clipboard.writeText(text);
                      toast({
                        title: "Copied!",
                        description: "Promo code copied to clipboard",
                      });
                    };

                    const totalRevenue = transactions.reduce((sum: number, t: any) => sum + (t.revenueShareAmount || 0), 0);
                    const totalSales = transactions.reduce((sum: number, t: any) => sum + (t.amount || 0), 0);

                    return (
                      <Card className="p-6" key={partner.id} data-testid={`partner-revenue-${partner.id}`}>
                        <div className="space-y-4">
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="font-serif text-lg font-medium mb-1">{partner.businessName}</h3>
                              <p className="text-sm text-muted-foreground">{partner.email}</p>
                            </div>
                            <Badge variant="default">Revenue Share Partner</Badge>
                          </div>

                          <div className="grid grid-cols-3 gap-4 py-4 border-y">
                            <div>
                              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                                <CreditCard className="w-4 h-4" />
                                <span className="text-xs">Total Sales</span>
                              </div>
                              <div className="text-2xl font-bold">
                                {transactionsLoading ? <Skeleton className="h-8 w-20" /> : `$${(totalSales / 100).toFixed(2)}`}
                              </div>
                              <div className="text-xs text-muted-foreground">{transactions.length} transactions</div>
                            </div>
                            <div>
                              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                                <DollarSign className="w-4 h-4" />
                                <span className="text-xs">Revenue Share Owed</span>
                              </div>
                              <div className="text-2xl font-bold text-primary">
                                {transactionsLoading ? <Skeleton className="h-8 w-20" /> : `$${(totalRevenue / 100).toFixed(2)}`}
                              </div>
                            </div>
                            <div>
                              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                                <TrendingUp className="w-4 h-4" />
                                <span className="text-xs">Active Promo Codes</span>
                              </div>
                              <div className="text-2xl font-bold">
                                {promoCodesLoading ? <Skeleton className="h-8 w-12" /> : promoCodes.filter((p: any) => p.isActive).length}
                              </div>
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="font-medium">Promo Codes</h4>
                              <Button
                                size="sm"
                                onClick={() => setIsCreatingPromo(!isCreatingPromo)}
                                data-testid={`button-create-promo-${partner.id}`}
                              >
                                <Plus className="w-3 h-3 mr-1" />
                                Create Code
                              </Button>
                            </div>

                            {isCreatingPromo && (
                              <Card className="p-4 mb-3 bg-muted/50">
                                <div className="space-y-3">
                                  <div>
                                    <Label htmlFor={`revenue-share-${partner.id}`}>Revenue Share %</Label>
                                    <Input
                                      id={`revenue-share-${partner.id}`}
                                      type="number"
                                      min="1"
                                      max="100"
                                      value={revenueSharePercent}
                                      onChange={(e) => setRevenueSharePercent(parseInt(e.target.value) || 15)}
                                      data-testid={`input-revenue-share-${partner.id}`}
                                    />
                                  </div>
                                  <div>
                                    <Label htmlFor={`custom-code-${partner.id}`}>Custom Code (optional)</Label>
                                    <Input
                                      id={`custom-code-${partner.id}`}
                                      value={customCode}
                                      onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
                                      placeholder="Leave empty for auto-generated"
                                      data-testid={`input-custom-code-${partner.id}`}
                                    />
                                  </div>
                                  <div className="flex gap-2">
                                    <Button
                                      onClick={handleCreatePromoCode}
                                      disabled={createPromoCodeMutation.isPending}
                                      data-testid={`button-save-promo-${partner.id}`}
                                    >
                                      {createPromoCodeMutation.isPending ? "Creating..." : "Create"}
                                    </Button>
                                    <Button
                                      variant="outline"
                                      onClick={() => setIsCreatingPromo(false)}
                                      data-testid={`button-cancel-promo-${partner.id}`}
                                    >
                                      Cancel
                                    </Button>
                                  </div>
                                </div>
                              </Card>
                            )}

                            {promoCodesLoading ? (
                              <div className="space-y-2">
                                <Skeleton className="h-16 w-full" />
                                <Skeleton className="h-16 w-full" />
                              </div>
                            ) : promoCodes.length === 0 ? (
                              <div className="text-center text-sm text-muted-foreground py-4">
                                No promo codes yet. Create one to start tracking revenue.
                              </div>
                            ) : (
                              <div className="space-y-2">
                                {promoCodes.map((code: any) => (
                                  <div
                                    key={code.id}
                                    className="flex items-center justify-between p-3 rounded-md border bg-card"
                                    data-testid={`promo-code-${code.id}`}
                                  >
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2 mb-1">
                                        <code className="text-sm font-mono font-semibold">{code.code}</code>
                                        <Button
                                          size="icon"
                                          variant="ghost"
                                          onClick={() => copyToClipboard(code.code)}
                                          className="h-6 w-6"
                                          data-testid={`button-copy-${code.id}`}
                                        >
                                          <Copy className="w-3 h-3" />
                                        </Button>
                                        {code.isActive ? (
                                          <Badge variant="default" className="text-xs">Active</Badge>
                                        ) : (
                                          <Badge variant="outline" className="text-xs">Inactive</Badge>
                                        )}
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {code.revenueSharePercent}% revenue share • Created {new Date(code.createdAt).toLocaleDateString()}
                                      </div>
                                    </div>
                                    {code.isActive && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => deactivatePromoCodeMutation.mutate(code.id)}
                                        disabled={deactivatePromoCodeMutation.isPending}
                                        data-testid={`button-deactivate-${code.id}`}
                                      >
                                        Deactivate
                                      </Button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {transactions.length > 0 && (
                            <div>
                              <h4 className="font-medium mb-3">Recent Transactions</h4>
                              <div className="space-y-2 max-h-64 overflow-y-auto">
                                {transactions.slice(0, 5).map((txn: any) => (
                                  <div
                                    key={txn.id}
                                    className="flex items-center justify-between p-3 rounded-md border bg-card text-sm"
                                    data-testid={`transaction-${txn.id}`}
                                  >
                                    <div>
                                      <div className="font-medium">${(txn.amount / 100).toFixed(2)}</div>
                                      <div className="text-xs text-muted-foreground">
                                        {new Date(txn.transactionDate).toLocaleDateString()} • {txn.posSystem}
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <div className="font-medium text-primary">${(txn.revenueShareAmount / 100).toFixed(2)}</div>
                                      <div className="text-xs text-muted-foreground">Revenue share</div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                              {transactions.length > 5 && (
                                <div className="text-xs text-muted-foreground text-center mt-2">
                                  Showing 5 of {transactions.length} transactions
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </Card>
                    );
                  };

                  return <PromoCodeManager key={partner.id} />;
                })}
              </div>
            );
          })()}
          </div>
        )}

        {/* User Suggestions Section */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Lightbulb className="w-6 h-6" />
              <h2 className="font-serif text-2xl font-semibold">User Suggestions</h2>
            </div>
          </div>

          <div className="overflow-y-auto pr-2" style={{ maxHeight: '600px' }}>
            <div className="space-y-4">
              {suggestions.length === 0 ? (
              <Card className="p-8">
                <div className="text-center text-muted-foreground">
                  <Lightbulb className="w-12 h-12 mx-auto mb-2 opacity-30" />
                  <p>No user suggestions yet</p>
                </div>
              </Card>
            ) : (
              suggestions.map(suggestion => (
                <Card key={suggestion.id} className="p-4 sm:p-6" data-testid={`suggestion-${suggestion.id}`}>
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center flex-wrap gap-2 sm:gap-3 mb-2">
                        <h3 className="font-serif text-lg font-medium">{suggestion.title}</h3>
                        <Badge 
                          variant={
                            suggestion.status === 'pending' ? 'secondary' :
                            suggestion.status === 'approved' ? 'default' :
                            'outline'
                          }
                          data-testid={`badge-status-${suggestion.id}`}
                        >
                          {suggestion.status}
                        </Badge>
                      </div>
                      
                      <p className="text-sm text-muted-foreground mb-3">{suggestion.description}</p>
                      
                      {suggestion.status === 'pending' && (
                        <div className="mb-3">
                          <ContentModerator
                            content={`${suggestion.title}\n\n${suggestion.description}`}
                          />
                        </div>
                      )}
                      
                      {suggestion.location && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
                          <MapPin className="w-3 h-3" />
                          {suggestion.location}
                        </div>
                      )}
                      
                      {suggestion.category && (
                        <div className="mb-2">
                          <Badge variant="outline">{suggestion.category}</Badge>
                        </div>
                      )}
                      
                      {suggestion.website && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
                          <Globe className="w-3 h-3" />
                          <a 
                            href={suggestion.website} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="hover:underline truncate"
                          >
                            {suggestion.website}
                          </a>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <User className="w-3 h-3" />
                        <span>{suggestion.user.firstName} {suggestion.user.lastName}</span>
                        {suggestion.createdAt && (
                          <>
                            <span>•</span>
                            <span>{formatDistanceToNow(new Date(suggestion.createdAt), { addSuffix: true })}</span>
                          </>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex sm:flex-col gap-2 flex-shrink-0">
                      <Select
                        value={suggestion.status}
                        onValueChange={(value) => updateSuggestionStatusMutation.mutate({ id: suggestion.id, status: value })}
                      >
                        <SelectTrigger className="w-full sm:w-32" data-testid={`select-status-${suggestion.id}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="approved">Approved</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                      
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => handleConvertToProspect(suggestion)}
                        disabled={!suggestion.website}
                        data-testid={`button-convert-prospect-${suggestion.id}`}
                      >
                        <Building2 className="w-4 h-4 mr-1" />
                        Convert
                      </Button>
                      
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteSuggestion(suggestion.id)}
                        data-testid={`button-delete-suggestion-${suggestion.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
              )}
            </div>
          </div>
        </div>

        {/* Pending Activities Section */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-2xl font-semibold">Pending Activities</h2>
            {pendingActivities.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {pendingActivities.length} pending
              </Badge>
            )}
          </div>
          
          <ScrollArea className="h-[600px]">
            <div className="space-y-4 pr-4">
              {pendingLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-32" />
                  ))}
                </div>
              ) : pendingActivities.length === 0 ? (
                <Card className="p-12">
                  <div className="text-center text-muted-foreground">
                    <CheckCircle2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No pending activities to review</p>
                  </div>
                </Card>
              ) : (
                pendingActivities.map((activity) => (
                <Card key={activity.id} className="p-6" data-testid={`pending-activity-${activity.id}`}>
                  <div className="flex gap-6">
                    {activity.imageUrl && (
                      <img
                        src={activity.imageUrl}
                        alt={activity.title}
                        className="w-32 h-32 object-cover rounded"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div>
                          <h3 className="font-semibold text-lg mb-1">{activity.title}</h3>
                          <Badge variant="secondary">{activity.category.name}</Badge>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => approveActivityMutation.mutate(activity.id)}
                            disabled={approveActivityMutation.isPending || rejectActivityMutation.isPending}
                            data-testid={`button-approve-${activity.id}`}
                          >
                            <CheckCircle2 className="w-4 h-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => rejectActivityMutation.mutate(activity.id)}
                            disabled={approveActivityMutation.isPending || rejectActivityMutation.isPending}
                            data-testid={`button-reject-${activity.id}`}
                          >
                            <X className="w-4 h-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      </div>
                      <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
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
                        {activity.priceRange && (
                          <Badge variant="outline" className="capitalize">
                            {activity.priceRange}
                          </Badge>
                        )}
                        {activity.timeOfDay && (
                          <span className="capitalize">{activity.timeOfDay}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
                ))
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Activities Section */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-2xl font-semibold">Activities</h2>
            <Dialog open={activityDialogOpen} onOpenChange={(open) => {
              setActivityDialogOpen(open);
              if (!open) resetActivityForm();
            }}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-activity">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Activity
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingActivity ? "Edit Activity" : "Create Activity"}</DialogTitle>
                  <DialogDescription>
                    {editingActivity ? "Update the activity details" : "Add a new date night idea"}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleActivitySubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="activity-title">Title</Label>
                    <Input
                      id="activity-title"
                      value={activityForm.title}
                      onChange={(e) => setActivityForm({ ...activityForm, title: e.target.value })}
                      required
                      data-testid="input-activity-title"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label htmlFor="activity-description">Description</Label>
                      <DescriptionEnhancer
                        title={activityForm.title}
                        description={activityForm.description}
                        onEnhanced={(enhanced) => setActivityForm({ ...activityForm, description: enhanced })}
                      />
                    </div>
                    <Textarea
                      id="activity-description"
                      value={activityForm.description}
                      onChange={(e) => setActivityForm({ ...activityForm, description: e.target.value })}
                      rows={4}
                      required
                      data-testid="input-activity-description"
                    />
                  </div>
                  <div>
                    <Label htmlFor="activity-category">Category</Label>
                    <Select
                      value={activityForm.categoryId}
                      onValueChange={(value) => setActivityForm({ ...activityForm, categoryId: value })}
                      required
                    >
                      <SelectTrigger id="activity-category" data-testid="select-activity-category">
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* Structured Address Fields */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium">Address</h4>
                    <div>
                      <Label htmlFor="activity-street">Street Address (Optional)</Label>
                      <Input
                        id="activity-street"
                        value={activityForm.street}
                        onChange={(e) => setActivityForm({ ...activityForm, street: e.target.value })}
                        data-testid="input-activity-street"
                        placeholder="e.g., 123 Main St"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="activity-city">City *</Label>
                        <Input
                          id="activity-city"
                          value={activityForm.city}
                          onChange={(e) => setActivityForm({ ...activityForm, city: e.target.value })}
                          required
                          data-testid="input-activity-city"
                          placeholder="e.g., Cincinnati"
                        />
                      </div>
                      <div>
                        <Label htmlFor="activity-state">State *</Label>
                        <Input
                          id="activity-state"
                          value={activityForm.state}
                          onChange={(e) => setActivityForm({ ...activityForm, state: e.target.value.toUpperCase() })}
                          required
                          maxLength={2}
                          data-testid="input-activity-state"
                          placeholder="e.g., OH"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="activity-zipcode">ZIP Code (Optional)</Label>
                      <Input
                        id="activity-zipcode"
                        value={activityForm.zipCode}
                        onChange={(e) => setActivityForm({ ...activityForm, zipCode: e.target.value })}
                        data-testid="input-activity-zipcode"
                        placeholder="e.g., 45202"
                        maxLength={10}
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="activity-website">Website (Optional)</Label>
                    <Input
                      id="activity-website"
                      type="text"
                      value={activityForm.website}
                      onChange={(e) => setActivityForm({ ...activityForm, website: e.target.value })}
                      data-testid="input-activity-website"
                      placeholder="example.com or https://example.com"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      https:// will be added automatically if missing
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label>Images (up to 7)</Label>
                      {activityForm.title && (activityForm.city || activityForm.street) && activityForm.imageUrls.length < 7 && (
                        <FetchPlacesPhotoButton
                          businessName={activityForm.title}
                          address={activityForm.street ? `${activityForm.street}, ${activityForm.city}, ${activityForm.state}` : `${activityForm.city}, ${activityForm.state}`}
                          onPhotoSelected={(photoUrl) => {
                            if (!activityForm.imageUrls.includes(photoUrl)) {
                              setActivityForm(prev => ({
                                ...prev,
                                imageUrls: [...prev.imageUrls, photoUrl].slice(0, 7)
                              }));
                              toast({
                                title: "Photo Added!",
                                description: "Google photo has been added to your image gallery below.",
                              });
                            }
                          }}
                          size="sm"
                          variant="outline"
                        />
                      )}
                    </div>
                    <div className="space-y-3">
                      {activityForm.imageUrls.length > 0 && (
                        <div className="border-2 border-primary/20 rounded-lg p-3 bg-primary/5">
                          <p className="text-sm font-medium mb-3 text-primary">
                            Uploaded Images ({activityForm.imageUrls.length}/7)
                          </p>
                          <div className="grid grid-cols-2 gap-3">
                            {activityForm.imageUrls.map((url, index) => (
                              <div key={index} className="relative h-32 border border-border rounded-md overflow-hidden bg-muted">
                                <img 
                                  src={url} 
                                  alt={`Activity image ${index + 1}`} 
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.style.display = 'none';
                                  }}
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="absolute top-1 right-1 bg-background/80 hover:bg-background h-6 w-6 p-0"
                                  onClick={() => {
                                    setActivityForm(prev => ({
                                      ...prev,
                                      imageUrls: prev.imageUrls.filter((_, i) => i !== index)
                                    }));
                                  }}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                                <div className="absolute bottom-1 left-1 bg-background/80 px-1.5 py-0.5 rounded text-xs">
                                  {index + 1}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {activityForm.imageUrls.length < 7 && (
                        <ObjectUploader
                          maxNumberOfFiles={7 - activityForm.imageUrls.length}
                          maxFileSize={10485760}
                          onGetUploadParameters={async () => {
                            const response = await fetch('/api/objects/upload', {
                              method: 'POST',
                              credentials: 'include',
                            });
                            if (!response.ok) {
                              throw new Error('Failed to get upload URL');
                            }
                            const { uploadURL } = await response.json();
                            return {
                              method: 'PUT' as const,
                              url: uploadURL,
                            };
                          }}
                          onComplete={async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
                            const uploadedFiles = result.successful || [];
                            const newImagePaths: string[] = [];
                            
                            for (const file of uploadedFiles) {
                              const response = await fetch('/api/activity-images', {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                credentials: 'include',
                                body: JSON.stringify({ imageURL: file.uploadURL }),
                              });
                              if (response.ok) {
                                const { objectPath } = await response.json();
                                newImagePaths.push(objectPath);
                              }
                            }
                            
                            if (newImagePaths.length > 0) {
                              setActivityForm(prev => ({ 
                                ...prev, 
                                imageUrls: [...prev.imageUrls, ...newImagePaths].slice(0, 7)
                              }));
                              toast({ 
                                title: "Success", 
                                description: `${newImagePaths.length} image(s) uploaded successfully` 
                              });
                            }
                          }}
                          buttonVariant="outline"
                          buttonSize="sm"
                        >
                          <div className="flex items-center gap-2">
                            <span>
                              {activityForm.imageUrls.length === 0 
                                ? 'Upload Images' 
                                : `Add More (${activityForm.imageUrls.length}/7)`}
                            </span>
                          </div>
                        </ObjectUploader>
                      )}
                    </div>
                  </div>
                  
                  {/* Payment Fields */}
                  <div className="space-y-4 p-4 rounded-md bg-muted/30 border">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="activity-is-paid" className="text-base font-semibold">Paid Activity (Groupon-style)</Label>
                        <p className="text-sm text-muted-foreground">
                          Enable if this activity requires payment to purchase
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        id="activity-is-paid"
                        checked={activityForm.isPaid}
                        onChange={(e) => setActivityForm({ 
                          ...activityForm, 
                          isPaid: e.target.checked,
                          price: e.target.checked ? activityForm.price : undefined
                        })}
                        className="h-4 w-4"
                        data-testid="checkbox-activity-is-paid"
                      />
                    </div>
                    {activityForm.isPaid && (
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="activity-actual-price">Price (in dollars)</Label>
                          <Input
                            id="activity-actual-price"
                            type="number"
                            step="0.01"
                            min="0"
                            value={activityForm.price !== undefined ? activityForm.price / 100 : ""}
                            onChange={(e) => {
                              const value = e.target.value;
                              if (value === "") {
                                setActivityForm({ ...activityForm, price: undefined });
                              } else {
                                const dollars = parseFloat(value);
                                const cents = Math.round(dollars * 100);
                                setActivityForm({ ...activityForm, price: cents });
                              }
                            }}
                            placeholder="e.g., 29.99"
                            data-testid="input-activity-price"
                            required={activityForm.isPaid}
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            Enter the purchase price for this activity
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="activity-business">Partner Business (optional)</Label>
                            <Select
                              value={activityForm.businessEntityId || "none"}
                              onValueChange={(value) => setActivityForm({ ...activityForm, businessEntityId: value === "none" ? undefined : value })}
                            >
                              <SelectTrigger id="activity-business" data-testid="select-activity-business">
                                <SelectValue placeholder="Select a partner" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">No Partner</SelectItem>
                                {businessEntities.map((business) => (
                                  <SelectItem key={business.id} value={business.id}>
                                    {business.businessName}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground mt-1">
                              Assign to a partner for revenue sharing
                            </p>
                          </div>

                          <div>
                            <Label htmlFor="activity-revenue-share">Revenue Share % (optional)</Label>
                            <Input
                              id="activity-revenue-share"
                              type="number"
                              min="0"
                              max="100"
                              step="1"
                              value={activityForm.revenueSharePercent || ''}
                              onChange={(e) => setActivityForm({ ...activityForm, revenueSharePercent: e.target.value ? parseInt(e.target.value) : undefined })}
                              placeholder="90"
                              data-testid="input-activity-revenue-share"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                              Override partner's default (0-100%)
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Featured Fields */}
                  <div className="space-y-4 p-4 rounded-md bg-primary/5 border border-primary/20">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="activity-featured" className="text-base font-semibold">Feature This Activity</Label>
                        <p className="text-sm text-muted-foreground">
                          Featured activities appear first in search results with a special badge
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        id="activity-featured"
                        checked={activityForm.featured}
                        onChange={(e) => setActivityForm({ 
                          ...activityForm, 
                          featured: e.target.checked,
                          featuredUntil: e.target.checked ? activityForm.featuredUntil : undefined
                        })}
                        className="h-4 w-4"
                        data-testid="checkbox-activity-featured"
                      />
                    </div>
                    {activityForm.featured && (
                      <div>
                        <Label htmlFor="activity-featured-until">Featured Until (Optional)</Label>
                        <Input
                          id="activity-featured-until"
                          type="datetime-local"
                          value={activityForm.featuredUntil || ""}
                          onChange={(e) => setActivityForm({ ...activityForm, featuredUntil: e.target.value })}
                          data-testid="input-activity-featured-until"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Leave blank to feature indefinitely
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="activity-price">Price Range (Display Only)</Label>
                      <Select
                        value={activityForm.priceRange}
                        onValueChange={(value) => setActivityForm({ ...activityForm, priceRange: value })}
                      >
                        <SelectTrigger id="activity-price" data-testid="select-activity-price">
                          <SelectValue placeholder="Select price" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="free">Free</SelectItem>
                          <SelectItem value="budget">Budget</SelectItem>
                          <SelectItem value="moderate">Moderate</SelectItem>
                          <SelectItem value="expensive">Expensive</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="activity-time">Time of Day</Label>
                      <Select
                        value={activityForm.timeOfDay}
                        onValueChange={(value) => setActivityForm({ ...activityForm, timeOfDay: value })}
                      >
                        <SelectTrigger id="activity-time" data-testid="select-activity-time">
                          <SelectValue placeholder="Select time" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="morning">Morning</SelectItem>
                          <SelectItem value="afternoon">Afternoon</SelectItem>
                          <SelectItem value="evening">Evening</SelectItem>
                          <SelectItem value="night">Night</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="activity-duration">Duration</Label>
                      <Select
                        value={activityForm.duration}
                        onValueChange={(value) => setActivityForm({ ...activityForm, duration: value })}
                      >
                        <SelectTrigger id="activity-duration" data-testid="select-activity-duration">
                          <SelectValue placeholder="Select duration" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="quick">Quick (1-2 hours)</SelectItem>
                          <SelectItem value="half-day">Half Day (3-5 hours)</SelectItem>
                          <SelectItem value="full-day">Full Day (6+ hours)</SelectItem>
                          <SelectItem value="multi-day">Multi-Day</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setActivityDialogOpen(false);
                        resetActivityForm();
                      }}
                      data-testid="button-cancel-activity"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createActivityMutation.isPending || updateActivityMutation.isPending}
                      data-testid="button-save-activity"
                    >
                      {editingActivity ? "Update" : "Create"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Activities Search and Filter */}
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="flex-1">
              <Input
                type="search"
                placeholder="Search activities by name or location..."
                value={activitySearch}
                onChange={(e) => setActivitySearch(e.target.value)}
                className="w-full"
                data-testid="input-search-activities"
              />
            </div>
            <Select
              value={activityCategoryFilter}
              onValueChange={setActivityCategoryFilter}
            >
              <SelectTrigger className="w-full sm:w-48" data-testid="select-filter-category">
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-y-auto pr-2" style={{ maxHeight: '600px' }}>
            <div className="space-y-4">
              {activities.filter((activity) => {
                const matchesSearch = activitySearch === "" || 
                  activity.title.toLowerCase().includes(activitySearch.toLowerCase()) ||
                  activity.location.toLowerCase().includes(activitySearch.toLowerCase());
                const matchesCategory = activityCategoryFilter === "all" || 
                  activity.categoryId === activityCategoryFilter;
                return matchesSearch && matchesCategory;
              }).length === 0 && (activitySearch || activityCategoryFilter !== "all") ? (
                <Card className="p-8 text-center">
                  <MapPin className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                  <p className="text-muted-foreground">No activities match your search</p>
                </Card>
              ) : (
                activities.filter((activity) => {
                const matchesSearch = activitySearch === "" || 
                  activity.title.toLowerCase().includes(activitySearch.toLowerCase()) ||
                  activity.location.toLowerCase().includes(activitySearch.toLowerCase());
                const matchesCategory = activityCategoryFilter === "all" || 
                  activity.categoryId === activityCategoryFilter;
                return matchesSearch && matchesCategory;
              }).map((activity) => (
              <Card key={activity.id} className="p-4">
                <div className="flex gap-4">
                  <div className="w-24 h-24 rounded-md overflow-hidden bg-muted flex-shrink-0">
                    {activity.imageUrl ? (
                      <img
                        src={activity.imageUrl}
                        alt={activity.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-accent/10">
                        <MapPin className="w-6 h-6 text-muted-foreground/30" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-serif text-lg font-medium truncate">{activity.title}</h3>
                          {activity.featured && (
                            <Badge className="bg-primary text-primary-foreground flex-shrink-0" data-testid={`badge-featured-${activity.id}`}>
                              <Star className="w-3 h-3 mr-1 fill-current" />
                              Featured
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="secondary">{activity.category.name}</Badge>
                          <span className="text-sm text-muted-foreground flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {activity.location}
                          </span>
                        </div>
                        {activity.website && (
                          <a 
                            href={activity.website} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-xs text-primary hover:underline flex items-center gap-1"
                            data-testid={`link-activity-website-${activity.id}`}
                          >
                            <Globe className="w-3 h-3" />
                            {activity.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                          </a>
                        )}
                      </div>
                      <div className="flex gap-1 flex-shrink-0">
                        <Button
                          size="icon"
                          variant={activity.featured ? "default" : "ghost"}
                          onClick={() => toggleFeaturedMutation.mutate(activity.id)}
                          disabled={toggleFeaturedMutation.isPending}
                          title={activity.featured ? "Remove from featured" : "Mark as featured"}
                          data-testid={`button-toggle-featured-${activity.id}`}
                        >
                          <Star className={activity.featured ? "w-4 h-4 fill-current" : "w-4 h-4"} />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleEditActivity(activity)}
                          data-testid={`button-edit-activity-${activity.id}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDeleteActivity(activity.id)}
                          data-testid={`button-delete-activity-${activity.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{activity.description}</p>
                  </div>
                </div>
              </Card>
              ))
              )}
            </div>
          </div>
        </div>

        {/* Members Section */}
        <div id="members-section">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <User className="w-6 h-6" />
              <h2 className="font-serif text-2xl font-semibold">Members</h2>
            </div>
            <Badge variant="secondary" data-testid="badge-total-members">
              {users.length} Total Members
            </Badge>
          </div>

          {/* Members Search */}
          <div className="mb-4">
            <Input
              type="search"
              placeholder="Search members by name or email..."
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              className="w-full"
              data-testid="input-search-members"
            />
          </div>

          <div className="overflow-y-auto pr-2" style={{ maxHeight: '600px' }}>
            {users.length === 0 ? (
            <Card className="p-8 text-center">
              <User className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
              <p className="text-muted-foreground">No members yet</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {users.filter((member) => {
                if (memberSearch === "") return true;
                const searchLower = memberSearch.toLowerCase();
                const fullName = `${member.firstName || ''} ${member.lastName || ''}`.toLowerCase();
                const email = (member.email || '').toLowerCase();
                return fullName.includes(searchLower) || email.includes(searchLower);
              }).length === 0 && memberSearch ? (
                <div className="col-span-full">
                  <Card className="p-8 text-center">
                    <User className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                    <p className="text-muted-foreground">No members match your search</p>
                  </Card>
                </div>
              ) : (
                users.filter((member) => {
                  if (memberSearch === "") return true;
                  const searchLower = memberSearch.toLowerCase();
                  const fullName = `${member.firstName || ''} ${member.lastName || ''}`.toLowerCase();
                  const email = (member.email || '').toLowerCase();
                  return fullName.includes(searchLower) || email.includes(searchLower);
                }).map((member) => (
                <Card key={member.id} className="p-4" data-testid={`card-member-${member.id}`}>
                  <div className="flex items-start gap-3">
                    {member.profileImageUrl ? (
                      <img
                        src={member.profileImageUrl}
                        alt={`${member.firstName} ${member.lastName}`}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="w-6 h-6 text-primary" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium truncate" data-testid={`text-member-name-${member.id}`}>
                          {member.firstName && member.lastName
                            ? `${member.firstName} ${member.lastName}`
                            : member.email || 'Unknown User'}
                        </h3>
                        {member.isAdmin && (
                          <Badge variant="default" className="text-xs">Admin</Badge>
                        )}
                      </div>
                      {member.email && (
                        <p className="text-sm text-muted-foreground truncate mb-2" data-testid={`text-member-email-${member.id}`}>
                          {member.email}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                        <span data-testid={`text-member-favorites-${member.id}`}>❤️ {member.favoritesCount} favorites</span>
                        <span data-testid={`text-member-reviews-${member.id}`}>⭐ {member.reviewsCount} reviews</span>
                        <span data-testid={`text-member-suggestions-${member.id}`}>💡 {member.suggestionsCount} ideas</span>
                      </div>
                      {member.createdAt && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Joined {formatDistanceToNow(new Date(member.createdAt), { addSuffix: true })}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
                ))
              )}
            </div>
          )}
          </div>
        </div>

        {/* Content Import Section */}
        <div id="content-import-section" className="mt-12">
          <div className="flex items-center gap-2 mb-6">
            <Database className="w-6 h-6" />
            <h2 className="font-serif text-2xl font-semibold">Content Import</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-6">
            Batch import real activities from Google Places API across 50 US cities and 6 categories (~3,000 activities)
          </p>
          <IngestionManager />
        </div>

        {/* Settings Section */}
        <div id="settings-section" className="mt-12">
          <div className="flex items-center gap-2 mb-6">
            <h2 className="font-serif text-2xl font-semibold">Settings</h2>
          </div>
          
          <TipSettingsAdmin />
        </div>
      </main>

      {/* Partnership Tier Dialog */}
      <Dialog open={partnershipTierDialogOpen} onOpenChange={(open) => {
        setPartnershipTierDialogOpen(open);
        if (!open) resetPartnershipTierForm();
      }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPartnershipTier ? "Edit Partnership Tier" : "Create Partnership Tier"}</DialogTitle>
            <DialogDescription>
              Create partnership packages to display on the /partners page.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePartnershipTierSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="tier-name">Name *</Label>
                <Input
                  id="tier-name"
                  required
                  value={partnershipTierForm.name}
                  onChange={(e) => setPartnershipTierForm({ ...partnershipTierForm, name: e.target.value })}
                  placeholder="Featured Partner"
                  data-testid="input-tier-name"
                />
              </div>
              <div>
                <Label htmlFor="tier-slug">Slug * (URL-friendly)</Label>
                <Input
                  id="tier-slug"
                  required
                  value={partnershipTierForm.slug}
                  onChange={(e) => setPartnershipTierForm({ ...partnershipTierForm, slug: e.target.value })}
                  placeholder="featured-partner"
                  data-testid="input-tier-slug"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="tier-headline">Headline *</Label>
              <Input
                id="tier-headline"
                required
                value={partnershipTierForm.headline}
                onChange={(e) => setPartnershipTierForm({ ...partnershipTierForm, headline: e.target.value })}
                placeholder="Premium placement with top visibility"
                data-testid="input-tier-headline"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="tier-price-type">Price Type *</Label>
                <Select
                  value={partnershipTierForm.priceType}
                  onValueChange={(value) => setPartnershipTierForm({ ...partnershipTierForm, priceType: value as "flat" | "custom" | "rev_share" })}
                >
                  <SelectTrigger id="tier-price-type" data-testid="select-tier-price-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="flat">Flat Rate</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                    <SelectItem value="rev_share">Revenue Share</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {partnershipTierForm.priceType === 'flat' && (
                <>
                  <div>
                    <Label htmlFor="tier-price-amount">Price (in dollars)</Label>
                    <Input
                      id="tier-price-amount"
                      type="number"
                      min="0"
                      value={partnershipTierForm.priceAmount ? partnershipTierForm.priceAmount / 100 : ''}
                      onChange={(e) => setPartnershipTierForm({ ...partnershipTierForm, priceAmount: e.target.value ? parseInt(e.target.value) * 100 : undefined })}
                      placeholder="99"
                      data-testid="input-tier-price-amount"
                    />
                  </div>
                  <div>
                    <Label htmlFor="tier-billing-period">Billing Period</Label>
                    <Select
                      value={partnershipTierForm.billingPeriod || 'month'}
                      onValueChange={(value) => setPartnershipTierForm({ ...partnershipTierForm, billingPeriod: value as "month" | "year" })}
                    >
                      <SelectTrigger id="tier-billing-period" data-testid="select-tier-billing-period">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="month">Per Month</SelectItem>
                        <SelectItem value="year">Per Year</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
            </div>

            <div>
              <Label htmlFor="tier-badge-label">Badge Label (optional)</Label>
              <Input
                id="tier-badge-label"
                value={partnershipTierForm.badgeLabel}
                onChange={(e) => setPartnershipTierForm({ ...partnershipTierForm, badgeLabel: e.target.value })}
                placeholder="MOST POPULAR"
                data-testid="input-tier-badge-label"
              />
            </div>

            <div>
              <Label htmlFor="tier-description">Description *</Label>
              <Textarea
                id="tier-description"
                required
                value={partnershipTierForm.description}
                onChange={(e) => setPartnershipTierForm({ ...partnershipTierForm, description: e.target.value })}
                placeholder="Great for getting started with basic exposure"
                rows={3}
                data-testid="input-tier-description"
              />
            </div>

            <div>
              <Label>Features</Label>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    value={newFeature}
                    onChange={(e) => setNewFeature(e.target.value)}
                    placeholder="Add a feature..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (newFeature.trim()) {
                          setPartnershipTierForm({ 
                            ...partnershipTierForm, 
                            features: [...partnershipTierForm.features, newFeature.trim()] 
                          });
                          setNewFeature('');
                        }
                      }
                    }}
                    data-testid="input-tier-new-feature"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      if (newFeature.trim()) {
                        setPartnershipTierForm({ 
                          ...partnershipTierForm, 
                          features: [...partnershipTierForm.features, newFeature.trim()] 
                        });
                        setNewFeature('');
                      }
                    }}
                    data-testid="button-add-feature"
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {partnershipTierForm.features.map((feature, index) => (
                    <Badge key={index} variant="secondary" className="gap-2">
                      {feature}
                      <X
                        className="w-3 h-3 cursor-pointer hover:text-destructive"
                        onClick={() => {
                          setPartnershipTierForm({
                            ...partnershipTierForm,
                            features: partnershipTierForm.features.filter((_, i) => i !== index)
                          });
                        }}
                      />
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="tier-sort-order">Sort Order</Label>
                <Input
                  id="tier-sort-order"
                  type="number"
                  min="0"
                  value={partnershipTierForm.sortOrder}
                  onChange={(e) => setPartnershipTierForm({ ...partnershipTierForm, sortOrder: parseInt(e.target.value) || 0 })}
                  data-testid="input-tier-sort-order"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="tier-is-featured"
                  checked={partnershipTierForm.isFeatured}
                  onChange={(e) => setPartnershipTierForm({ ...partnershipTierForm, isFeatured: e.target.checked })}
                  className="h-4 w-4"
                  data-testid="checkbox-tier-is-featured"
                />
                <Label htmlFor="tier-is-featured" className="cursor-pointer">Featured</Label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="tier-is-active"
                  checked={partnershipTierForm.isActive}
                  onChange={(e) => setPartnershipTierForm({ ...partnershipTierForm, isActive: e.target.checked })}
                  className="h-4 w-4"
                  data-testid="checkbox-tier-is-active"
                />
                <Label htmlFor="tier-is-active" className="cursor-pointer">Active</Label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPartnershipTierDialogOpen(false)}
                data-testid="button-cancel-tier"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createPartnershipTierMutation.isPending || updatePartnershipTierMutation.isPending}
                data-testid="button-save-tier"
              >
                {editingPartnershipTier ? "Update" : "Create"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Package Dialog */}
      <Dialog open={packageDialogOpen} onOpenChange={(open) => {
        setPackageDialogOpen(open);
        if (!open) {
          resetPackageForm();
        }
      }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingPackage ? "Edit Package" : "Create Package"}</DialogTitle>
          <DialogDescription>
            Create curated date night packages with multiple activities.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handlePackageSubmit} className="space-y-4">
          <div>
            <Label htmlFor="package-name">Package Name *</Label>
            <Input
              id="package-name"
              required
              value={packageForm.name}
              onChange={(e) => setPackageForm({ ...packageForm, name: e.target.value })}
              placeholder="Romantic Evening Package"
              data-testid="input-package-name"
            />
          </div>

          <div>
            <Label htmlFor="package-description">Description *</Label>
            <Textarea
              id="package-description"
              required
              value={packageForm.description}
              onChange={(e) => setPackageForm({ ...packageForm, description: e.target.value })}
              placeholder="A perfect evening including dinner, dessert, and a romantic activity..."
              rows={4}
              data-testid="input-package-description"
            />
          </div>

          <div>
            <Label htmlFor="package-price">Price (USD) *</Label>
            <Input
              id="package-price"
              type="number"
              required
              min="0"
              step="0.01"
              value={packageForm.price || ''}
              onChange={(e) => setPackageForm({ ...packageForm, price: e.target.value ? parseFloat(e.target.value) : undefined })}
              placeholder="99.99"
              data-testid="input-package-price"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="package-business">Partner Business (optional)</Label>
              <Select
                value={packageForm.businessEntityId || "none"}
                onValueChange={(value) => setPackageForm({ ...packageForm, businessEntityId: value === "none" ? undefined : value })}
              >
                <SelectTrigger id="package-business" data-testid="select-package-business">
                  <SelectValue placeholder="Select a partner" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Partner</SelectItem>
                  {businessEntities.map((business) => (
                    <SelectItem key={business.id} value={business.id}>
                      {business.businessName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                Assign this package to a partner for revenue sharing
              </p>
            </div>

            <div>
              <Label htmlFor="package-revenue-share">Revenue Share % (optional)</Label>
              <Input
                id="package-revenue-share"
                type="number"
                min="0"
                max="100"
                step="1"
                value={packageForm.revenueSharePercent || ''}
                onChange={(e) => setPackageForm({ ...packageForm, revenueSharePercent: e.target.value ? parseInt(e.target.value) : undefined })}
                placeholder="90"
                data-testid="input-package-revenue-share"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Override partner's default revenue share (0-100%)
              </p>
            </div>
          </div>

          <div>
            <Label htmlFor="package-image">Main Image URL (optional)</Label>
            <Input
              id="package-image"
              type="url"
              value={packageForm.imageUrl}
              onChange={(e) => setPackageForm({ ...packageForm, imageUrl: e.target.value })}
              placeholder="https://..."
              data-testid="input-package-image"
            />
          </div>

          <div>
            <Label>Additional Images (up to 7 total)</Label>
            <ObjectUploader
              maxNumberOfFiles={7}
              onGetUploadParameters={async () => {
                const response = await fetch("/api/object-storage/upload-url");
                const data = await response.json();
                return {
                  method: "PUT" as const,
                  url: data.uploadURL,
                };
              }}
              onComplete={(result) => {
                const urls = result.successful?.map(file => file.uploadURL || '').filter(Boolean) || [];
                setPackageForm({ ...packageForm, imageUrls: [...packageForm.imageUrls, ...urls] });
              }}
            >
              Upload Images
            </ObjectUploader>
            {packageForm.imageUrls.length > 0 && (
              <div className="mt-2 text-sm text-muted-foreground">
                {packageForm.imageUrls.length} image(s) uploaded
              </div>
            )}
          </div>

          <div>
            <Label>Select Activities to Include *</Label>
            <div className="mt-2 max-h-60 overflow-y-auto border rounded-md p-4 space-y-2">
              {activities.map((activity) => (
                <div key={activity.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id={`activity-${activity.id}`}
                    checked={selectedActivities.has(activity.id)}
                    onChange={(e) => {
                      const newSelected = new Set(selectedActivities);
                      if (e.target.checked) {
                        newSelected.add(activity.id);
                      } else {
                        newSelected.delete(activity.id);
                      }
                      setSelectedActivities(newSelected);
                    }}
                    className="w-4 h-4"
                    data-testid={`checkbox-activity-${activity.id}`}
                  />
                  <label htmlFor={`activity-${activity.id}`} className="text-sm cursor-pointer">
                    {activity.title}
                  </label>
                </div>
              ))}
            </div>
            {selectedActivities.size === 0 && (
              <p className="text-sm text-destructive mt-1">Please select at least one activity</p>
            )}
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="package-featured"
                checked={packageForm.featured}
                onChange={(e) => setPackageForm({ ...packageForm, featured: e.target.checked })}
                className="w-4 h-4"
                data-testid="checkbox-package-featured"
              />
              <Label htmlFor="package-featured" className="cursor-pointer">Featured Package</Label>
            </div>
            
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="package-active"
                checked={packageForm.isActive}
                onChange={(e) => setPackageForm({ ...packageForm, isActive: e.target.checked })}
                className="w-4 h-4"
                data-testid="checkbox-package-active"
              />
              <Label htmlFor="package-active" className="cursor-pointer">Active</Label>
            </div>
          </div>

          {packageForm.featured && (
            <div>
              <Label htmlFor="package-featured-until">Featured Until (optional)</Label>
              <Input
                id="package-featured-until"
                type="datetime-local"
                value={packageForm.featuredUntil || ''}
                onChange={(e) => setPackageForm({ ...packageForm, featuredUntil: e.target.value })}
                data-testid="input-package-featured-until"
              />
            </div>
          )}

          <div className="flex gap-2 justify-end pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPackageDialogOpen(false)}
              data-testid="button-cancel-package"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createPackageMutation.isPending || updatePackageMutation.isPending || selectedActivities.size === 0}
              data-testid="button-save-package"
            >
              {editingPackage ? "Update" : "Create"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete this{" "}
              {deletingActivity ? "activity" : deletingCategory ? "category" : deletingSuggestion ? "suggestion" : deletingPackage ? "package" : "partnership tier"}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleteActivityMutation.isPending || deleteCategoryMutation.isPending || deleteSuggestionMutation.isPending || deletePartnershipTierMutation.isPending || deletePackageMutation.isPending}
              data-testid="button-confirm-delete"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
