import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { DollarSign, CheckCircle } from "lucide-react";
import { format } from "date-fns";

interface PayoutWithDetails {
  payout: {
    id: string;
    businessEntityId: string;
    purchaseId: string;
    amount: number;
    status: string;
    createdAt: Date;
    paidAt?: Date;
  };
  business: {
    id: string;
    businessName: string;
  } | null;
  purchase: {
    id: string;
    amount: number;
  } | null;
}

export default function AdminPayouts() {
  const { toast } = useToast();

  const { data: payouts = [], isLoading } = useQuery<PayoutWithDetails[]>({
    queryKey: ["/api/admin/payouts"],
  });

  const markAsPaidMutation = useMutation({
    mutationFn: async (payoutId: string) => {
      return await apiRequest("PATCH", `/api/admin/payouts/${payoutId}/paid`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/payouts"] });
      toast({
        title: "Success",
        description: "Payout marked as paid",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update payout",
        variant: "destructive",
      });
    },
  });

  const pendingPayouts = payouts.filter(p => p.payout.status === 'pending');
  const paidPayouts = payouts.filter(p => p.payout.status === 'paid');
  const totalPending = pendingPayouts.reduce((sum, p) => sum + p.payout.amount, 0);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground">Loading payouts...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-gradient-to-r from-primary/10 to-primary/5 border-b">
        <div className="container mx-auto px-4 py-8">
          <h1 className="font-serif text-3xl font-semibold mb-2">Partner Payouts</h1>
          <p className="text-muted-foreground">Manage manual payouts to business partners</p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Payouts</CardTitle>
              <DollarSign className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${(totalPending / 100).toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {pendingPayouts.length} pending
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Paid Out</CardTitle>
              <CheckCircle className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{paidPayouts.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Total processed
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Payouts</CardTitle>
              <DollarSign className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{payouts.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                All time
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Pending Payouts */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Pending Payouts</CardTitle>
            <CardDescription>Payouts awaiting processing</CardDescription>
          </CardHeader>
          <CardContent>
            {pendingPayouts.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No pending payouts</p>
            ) : (
              <div className="space-y-4">
                {pendingPayouts.map(({ payout, business, purchase }) => (
                  <div
                    key={payout.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex-1">
                      <h4 className="font-semibold">{business?.businessName || 'Unknown Business'}</h4>
                      <p className="text-sm text-muted-foreground">
                        Purchase #{purchase?.id.slice(0, 8)} • Created {format(new Date(payout.createdAt), 'MMM dd, yyyy')}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-lg font-bold">${(payout.amount / 100).toFixed(2)}</p>
                        <Badge variant="secondary">Pending</Badge>
                      </div>
                      <Button
                        onClick={() => markAsPaidMutation.mutate(payout.id)}
                        disabled={markAsPaidMutation.isPending}
                        data-testid={`button-mark-paid-${payout.id}`}
                      >
                        Mark as Paid
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Paid Payouts */}
        <Card>
          <CardHeader>
            <CardTitle>Paid Payouts</CardTitle>
            <CardDescription>Recently processed payouts</CardDescription>
          </CardHeader>
          <CardContent>
            {paidPayouts.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No paid payouts yet</p>
            ) : (
              <div className="space-y-4">
                {paidPayouts.slice(0, 10).map(({ payout, business, purchase }) => (
                  <div
                    key={payout.id}
                    className="flex items-center justify-between p-4 border rounded-lg opacity-60"
                  >
                    <div className="flex-1">
                      <h4 className="font-semibold">{business?.businessName || 'Unknown Business'}</h4>
                      <p className="text-sm text-muted-foreground">
                        Purchase #{purchase?.id.slice(0, 8)} • Paid {payout.paidAt ? format(new Date(payout.paidAt), 'MMM dd, yyyy') : 'N/A'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold">${(payout.amount / 100).toFixed(2)}</p>
                      <Badge>Paid</Badge>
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
