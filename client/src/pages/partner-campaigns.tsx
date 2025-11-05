import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Plus, TrendingUp, Calendar, Target, Percent, Trash2, Edit } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";

const campaignSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  type: z.enum(['seasonal', 'flash_deal', 'bundle', 'loyalty']),
  discountPercent: z.coerce.number().min(0).max(100),
  startDate: z.string(),
  endDate: z.string(),
  maxRedemptions: z.coerce.number().min(1).optional(),
  targetAudience: z.string().optional(),
});

type CampaignFormData = z.infer<typeof campaignSchema>;

interface Campaign {
  id: string;
  name: string;
  description?: string;
  type: string;
  discountPercent: number;
  startDate: string;
  endDate: string;
  maxRedemptions?: number;
  currentRedemptions?: number;
  status: 'active' | 'scheduled' | 'ended';
  targetAudience?: string;
}

function CampaignCard({ campaign, onEdit, onDelete }: { campaign: Campaign; onEdit: () => void; onDelete: () => void }) {
  const { toast } = useToast();
  
  const { data: performance } = useQuery<{
    revenueGenerated?: number;
    conversionRate?: number;
    projectedRevenue?: number;
  }>({
    queryKey: ['/api/partner/campaigns', campaign.id, 'performance'],
    enabled: campaign.status === 'active',
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'scheduled': return 'bg-blue-500';
      case 'ended': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'seasonal': return 'Seasonal';
      case 'flash_deal': return 'Flash Deal';
      case 'bundle': return 'Bundle Offer';
      case 'loyalty': return 'Loyalty Reward';
      default: return type;
    }
  };

  return (
    <Card data-testid={`card-campaign-${campaign.id}`}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="flex items-center gap-2">
              {campaign.name}
              <Badge className={getStatusColor(campaign.status)}>{campaign.status}</Badge>
            </CardTitle>
            <CardDescription>{campaign.description}</CardDescription>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" onClick={onEdit} data-testid={`button-edit-${campaign.id}`}>
              <Edit className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onDelete} data-testid={`button-delete-${campaign.id}`}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex items-center gap-2">
            <Percent className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">
              <span className="font-semibold">{campaign.discountPercent}%</span> discount
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{getTypeLabel(campaign.type)}</Badge>
          </div>
        </div>

        <div className="grid gap-2 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>
              {format(new Date(campaign.startDate), 'MMM dd, yyyy')} - {format(new Date(campaign.endDate), 'MMM dd, yyyy')}
            </span>
          </div>
          {campaign.maxRedemptions && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Target className="h-4 w-4" />
              <span>
                {campaign.currentRedemptions || 0} / {campaign.maxRedemptions} redemptions
              </span>
            </div>
          )}
        </div>

        {performance && campaign.status === 'active' && (
          <div className="grid gap-2 p-3 bg-muted rounded-md">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Revenue Generated</span>
              <span className="font-semibold">${performance.revenueGenerated?.toFixed(2) || '0.00'}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Conversion Rate</span>
              <span className="font-semibold">{performance.conversionRate?.toFixed(1) || 0}%</span>
            </div>
            {performance.projectedRevenue && (
              <div className="flex items-center gap-2 text-sm">
                <TrendingUp className="h-3 w-3 text-green-500" />
                <span className="text-muted-foreground">
                  Projected: ${performance.projectedRevenue.toFixed(2)}
                </span>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CampaignForm({ onSuccess, editingCampaign }: { onSuccess: () => void; editingCampaign?: Campaign }) {
  const { toast } = useToast();
  
  const form = useForm<CampaignFormData>({
    resolver: zodResolver(campaignSchema),
    defaultValues: editingCampaign ? {
      name: editingCampaign.name,
      description: editingCampaign.description || '',
      type: editingCampaign.type as any,
      discountPercent: editingCampaign.discountPercent,
      startDate: editingCampaign.startDate.split('T')[0],
      endDate: editingCampaign.endDate.split('T')[0],
      maxRedemptions: editingCampaign.maxRedemptions,
      targetAudience: editingCampaign.targetAudience || '',
    } : {
      name: '',
      description: '',
      type: 'seasonal',
      discountPercent: 10,
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      targetAudience: '',
    }
  });

  const createMutation = useMutation({
    mutationFn: async (data: CampaignFormData) => {
      const payload = {
        ...data,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
      };
      
      if (editingCampaign) {
        return apiRequest('PATCH', `/api/partner/campaigns/${editingCampaign.id}`, payload);
      }
      
      return apiRequest('POST', '/api/partner/campaigns', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/partner/campaigns'] });
      toast({
        title: editingCampaign ? "Campaign updated" : "Campaign created",
        description: editingCampaign ? "Your campaign has been updated successfully." : "Your campaign has been created successfully.",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save campaign",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CampaignFormData) => {
    createMutation.mutate(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Campaign Name</FormLabel>
              <FormControl>
                <Input placeholder="Summer Promotion" {...field} data-testid="input-campaign-name" />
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
                <Textarea placeholder="Describe your campaign..." {...field} data-testid="textarea-campaign-description" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Campaign Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger data-testid="select-campaign-type">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="seasonal">Seasonal</SelectItem>
                  <SelectItem value="flash_deal">Flash Deal</SelectItem>
                  <SelectItem value="bundle">Bundle Offer</SelectItem>
                  <SelectItem value="loyalty">Loyalty Reward</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="discountPercent"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Discount Percentage</FormLabel>
              <FormControl>
                <Input type="number" min="0" max="100" {...field} data-testid="input-discount-percent" />
              </FormControl>
              <FormDescription>Enter a value between 0 and 100</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="startDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Start Date</FormLabel>
                <FormControl>
                  <Input type="date" {...field} data-testid="input-start-date" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="endDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>End Date</FormLabel>
                <FormControl>
                  <Input type="date" {...field} data-testid="input-end-date" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="maxRedemptions"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Maximum Redemptions (Optional)</FormLabel>
              <FormControl>
                <Input type="number" min="1" placeholder="Unlimited" {...field} data-testid="input-max-redemptions" />
              </FormControl>
              <FormDescription>Leave empty for unlimited redemptions</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="targetAudience"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Target Audience (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g., New customers, Premium members" {...field} data-testid="input-target-audience" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <DialogFooter>
          <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-campaign">
            {createMutation.isPending ? "Saving..." : editingCampaign ? "Update Campaign" : "Create Campaign"}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

export default function PartnerCampaigns() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | undefined>();

  const { data: campaigns, isLoading } = useQuery<Campaign[]>({
    queryKey: ['/api/partner/campaigns'],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest('DELETE', `/api/partner/campaigns/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/partner/campaigns'] });
      toast({
        title: "Campaign deleted",
        description: "Campaign has been deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete campaign",
        variant: "destructive",
      });
    },
  });

  const handleCreate = () => {
    setEditingCampaign(undefined);
    setDialogOpen(true);
  };

  const handleEdit = (campaign: Campaign) => {
    setEditingCampaign(campaign);
    setDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this campaign?')) {
      deleteMutation.mutate(id);
    }
  };

  const activeCampaigns = campaigns?.filter(c => c.status === 'active') || [];
  const scheduledCampaigns = campaigns?.filter(c => c.status === 'scheduled') || [];
  const endedCampaigns = campaigns?.filter(c => c.status === 'ended') || [];

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Marketing Campaigns</h1>
          <p className="text-muted-foreground">Create and manage promotional campaigns</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleCreate} data-testid="button-create-campaign">
              <Plus className="mr-2 h-4 w-4" />
              Create Campaign
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingCampaign ? 'Edit Campaign' : 'Create New Campaign'}</DialogTitle>
              <DialogDescription>
                {editingCampaign ? 'Update your campaign details' : 'Set up a new promotional campaign to boost sales'}
              </DialogDescription>
            </DialogHeader>
            <CampaignForm 
              onSuccess={() => setDialogOpen(false)} 
              editingCampaign={editingCampaign}
            />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-[300px]" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {activeCampaigns.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Active Campaigns</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {activeCampaigns.map((campaign) => (
                  <CampaignCard
                    key={campaign.id}
                    campaign={campaign}
                    onEdit={() => handleEdit(campaign)}
                    onDelete={() => handleDelete(campaign.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {scheduledCampaigns.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Scheduled Campaigns</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {scheduledCampaigns.map((campaign) => (
                  <CampaignCard
                    key={campaign.id}
                    campaign={campaign}
                    onEdit={() => handleEdit(campaign)}
                    onDelete={() => handleDelete(campaign.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {endedCampaigns.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Past Campaigns</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {endedCampaigns.map((campaign) => (
                  <CampaignCard
                    key={campaign.id}
                    campaign={campaign}
                    onEdit={() => handleEdit(campaign)}
                    onDelete={() => handleDelete(campaign.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {campaigns?.length === 0 && (
            <Card className="p-12">
              <div className="text-center space-y-4">
                <Target className="mx-auto h-12 w-12 text-muted-foreground" />
                <h3 className="text-xl font-semibold">No campaigns yet</h3>
                <p className="text-muted-foreground">Create your first campaign to start promoting your business</p>
                <Button onClick={handleCreate}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Your First Campaign
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
