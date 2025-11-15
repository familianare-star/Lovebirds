import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Search, Building2, MapPin, CheckCircle2, Mail, ArrowRight } from "lucide-react";
import type { Category, ProspectBusinessWithCategory } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";

type PublicProspect = Pick<ProspectBusinessWithCategory, 'id' | 'businessName' | 'categoryId' | 'address' | 'category' | 'claimStatus'>;

export default function ClaimBusinessPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [selectedProspect, setSelectedProspect] = useState<PublicProspect | null>(null);
  const [claimDialogOpen, setClaimDialogOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [claimSuccess, setClaimSuccess] = useState(false);

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['/api/categories'],
  });

  const filters = {
    ...(categoryFilter !== "all" && { categoryId: categoryFilter }),
    ...(searchTerm && { search: searchTerm }),
  };

  const { data: prospects = [], isLoading } = useQuery<PublicProspect[]>({
    queryKey: ['/api/claim-business/prospects', filters],
  });

  const claimMutation = useMutation({
    mutationFn: async ({ prospectId, email }: { prospectId: string; email: string }) => {
      return await apiRequest("POST", "/api/claim-business/initiate", { prospectId, email });
    },
    onSuccess: () => {
      setClaimSuccess(true);
      queryClient.invalidateQueries({ queryKey: ['/api/claim-business/prospects'] });
    },
    onError: (error: any) => {
      toast({
        title: "Claim Failed",
        description: error.message || "Failed to initiate claim. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleClaimClick = (prospect: PublicProspect) => {
    if (!user) {
      toast({
        title: "Login Required",
        description: "Please log in to claim your business.",
      });
      window.location.href = '/api/login';
      return;
    }

    setSelectedProspect(prospect);
    setEmail("");
    setClaimSuccess(false);
    setClaimDialogOpen(true);
  };

  const handleClaimSubmit = () => {
    if (!selectedProspect || !email) {
      toast({
        title: "Missing Information",
        description: "Please enter your business email address.",
        variant: "destructive",
      });
      return;
    }

    claimMutation.mutate({
      prospectId: selectedProspect.id,
      email,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => setLocation("/")}
                data-testid="button-back-home"
              >
                ← Back to Lovebirds
              </Button>
            </div>
            {!user && (
              <Button
                onClick={() => window.location.href = '/api/login'}
                data-testid="button-login"
              >
                Login to Claim
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="bg-gradient-to-br from-primary/5 via-background to-background border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center max-w-3xl mx-auto">
            <Building2 className="w-16 h-16 mx-auto mb-6 text-primary" />
            <h1 className="font-serif text-4xl md:text-5xl font-bold mb-4">
              Claim Your Business
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Is your business featured on Lovebirds? Claim it to manage your profile, 
              track analytics, and unlock partner benefits.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-primary" />
                <span>Free to claim</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-primary" />
                <span>Manage your listings</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-primary" />
                <span>Track performance</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="search">Search by business name or location</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search businesses..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-business"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="category">Filter by category</Label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger id="category" data-testid="select-category-filter">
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
          </div>
        </Card>

        {/* Results */}
        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading businesses...</p>
          </div>
        ) : prospects.length === 0 ? (
          <div className="text-center py-12">
            <Building2 className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <p className="text-lg text-muted-foreground mb-2">No businesses found</p>
            <p className="text-sm text-muted-foreground">
              Try adjusting your search or filters
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {prospects.map((prospect) => (
              <Card key={prospect.id} className="p-6 hover-elevate" data-testid={`card-prospect-${prospect.id}`}>
                <div className="flex flex-col h-full">
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="font-semibold text-lg">{prospect.businessName}</h3>
                      {prospect.claimStatus === 'pending_verification' && (
                        <Badge variant="secondary">Pending</Badge>
                      )}
                    </div>
                    {prospect.category && (
                      <Badge variant="outline" className="mb-3">
                        {prospect.category.name}
                      </Badge>
                    )}
                    {prospect.address && (
                      <div className="flex items-start gap-2 text-sm text-muted-foreground mb-4">
                        <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        <span>{prospect.address}</span>
                      </div>
                    )}
                  </div>
                  <Button
                    onClick={() => handleClaimClick(prospect)}
                    disabled={prospect.claimStatus === 'pending_verification'}
                    className="w-full"
                    data-testid={`button-claim-${prospect.id}`}
                  >
                    {prospect.claimStatus === 'pending_verification' ? (
                      'Claim Pending'
                    ) : (
                      <>
                        Claim This Business
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </>
                    )}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Claim Dialog */}
      <Dialog open={claimDialogOpen} onOpenChange={setClaimDialogOpen}>
        <DialogContent data-testid="dialog-claim-business">
          <DialogHeader>
            <DialogTitle>
              {claimSuccess ? 'Check Your Email' : 'Claim Your Business'}
            </DialogTitle>
            <DialogDescription>
              {claimSuccess 
                ? 'We\'ve sent a verification email. Click the link in the email to complete your claim.'
                : 'Verify ownership by entering your business email address.'
              }
            </DialogDescription>
          </DialogHeader>

          {claimSuccess ? (
            <div className="py-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Mail className="w-8 h-8 text-primary" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Verification Email Sent!</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  We've sent a verification link to <strong>{email}</strong>
                </p>
                <p className="text-sm text-muted-foreground">
                  Please check your inbox and click the verification link to complete your claim.
                  The link will expire in 24 hours.
                </p>
              </div>
              <Button
                onClick={() => setClaimDialogOpen(false)}
                className="w-full mt-6"
                data-testid="button-close-dialog"
              >
                Got it
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {selectedProspect && (
                <Card className="p-4 bg-muted/30">
                  <div className="flex items-start gap-3">
                    <Building2 className="w-5 h-5 text-primary mt-0.5" />
                    <div className="flex-1">
                      <h4 className="font-semibold">{selectedProspect.businessName}</h4>
                      {selectedProspect.address && (
                        <p className="text-sm text-muted-foreground">{selectedProspect.address}</p>
                      )}
                    </div>
                  </div>
                </Card>
              )}

              <div>
                <Label htmlFor="claim-email">Business Email Address</Label>
                <Input
                  id="claim-email"
                  type="email"
                  placeholder="you@yourbusiness.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  data-testid="input-claim-email"
                />
                <p className="text-xs text-muted-foreground mt-2">
                  Must match your business email domain for verification
                </p>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setClaimDialogOpen(false)}
                  className="flex-1"
                  data-testid="button-cancel-claim"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleClaimSubmit}
                  disabled={claimMutation.isPending || !email}
                  className="flex-1"
                  data-testid="button-submit-claim"
                >
                  {claimMutation.isPending ? 'Sending...' : 'Send Verification Email'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
