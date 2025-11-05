import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingBag, Calendar, CheckCircle2, Clock, QrCode, Mail, CheckCheck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface Purchase {
  id: string;
  userId: string;
  packageId: string;
  stripePaymentIntentId: string;
  amount: number;
  status: string;
  redemptionCode: string | null;
  isRedeemed: boolean;
  redeemedAt: Date | null;
  createdAt: Date;
  package: {
    id: string;
    name: string;
    description: string;
    price: number;
    imageUrl: string | null;
  };
}

export default function Purchases() {
  const { toast } = useToast();
  const { data: purchases, isLoading } = useQuery<Purchase[]>({
    queryKey: ['/api/purchases'],
  });

  const sendChecklistMutation = useMutation({
    mutationFn: async (purchaseId: string) => {
      return await apiRequest('/api/checklist/send', 'POST', { purchaseId });
    },
    onSuccess: () => {
      toast({
        title: "Checklist Sent!",
        description: "Check your email for your interactive date night checklist.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send checklist. Please try again.",
        variant: "destructive",
      });
    },
  });

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatPrice = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="max-w-4xl mx-auto px-4">
          <Skeleton className="h-10 w-64 mb-6" />
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-40 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="flex items-center gap-3 mb-6">
          <ShoppingBag className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-serif font-semibold">My Purchases</h1>
        </div>

        {!purchases || purchases.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <ShoppingBag className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <p className="text-lg text-muted-foreground mb-2">No purchases yet</p>
              <p className="text-sm text-muted-foreground">
                Browse our packages to find the perfect date night experience
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {purchases.map((purchase) => (
              <Card key={purchase.id} data-testid={`purchase-card-${purchase.id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <CardTitle className="text-xl mb-1">{purchase.package.name}</CardTitle>
                      <CardDescription>{purchase.package.description}</CardDescription>
                    </div>
                    {purchase.package.imageUrl && (
                      <img 
                        src={purchase.package.imageUrl} 
                        alt={purchase.package.name}
                        className="w-24 h-24 rounded-md object-cover"
                      />
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      <span>Purchased {formatDate(purchase.createdAt)}</span>
                    </div>
                    <div className="font-semibold">{formatPrice(purchase.amount)}</div>
                    {purchase.isRedeemed ? (
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200" data-testid={`badge-redeemed-${purchase.id}`}>
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Redeemed
                      </Badge>
                    ) : purchase.status === 'completed' ? (
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200" data-testid={`badge-ready-${purchase.id}`}>
                        <Clock className="w-3 h-3 mr-1" />
                        Ready to Redeem
                      </Badge>
                    ) : (
                      <Badge variant="outline" data-testid={`badge-pending-${purchase.id}`}>Pending</Badge>
                    )}
                  </div>

                  {purchase.redemptionCode && purchase.status === 'completed' && (
                    <div className="border-t pt-4 space-y-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-medium mb-1">Redemption Code</p>
                          <p className="text-2xl font-bold tracking-wider text-primary" data-testid={`redemption-code-${purchase.id}`}>
                            {purchase.redemptionCode}
                          </p>
                          {purchase.isRedeemed && purchase.redeemedAt && (
                            <p className="text-sm text-muted-foreground mt-1">
                              Redeemed on {formatDate(purchase.redeemedAt)}
                            </p>
                          )}
                        </div>
                        {!purchase.isRedeemed && (
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm" data-testid={`button-qr-${purchase.id}`}>
                                <QrCode className="w-4 h-4 mr-2" />
                                Show QR
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-md">
                              <DialogHeader>
                                <DialogTitle>Redemption QR Code</DialogTitle>
                                <DialogDescription>
                                  Show this QR code at the business location to redeem your package
                                </DialogDescription>
                              </DialogHeader>
                              <div className="flex flex-col items-center gap-4 py-4">
                                <div className="bg-white p-4 rounded-md">
                                  <QRCodeSVG 
                                    value={purchase.redemptionCode}
                                    size={200}
                                    level="H"
                                  />
                                </div>
                                <div className="text-center">
                                  <p className="text-sm text-muted-foreground mb-1">Code:</p>
                                  <p className="text-2xl font-bold tracking-wider">{purchase.redemptionCode}</p>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        )}
                      </div>
                      <div className="flex gap-3">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => sendChecklistMutation.mutate(purchase.id)}
                          disabled={sendChecklistMutation.isPending}
                          className="flex-1"
                          data-testid={`button-send-checklist-${purchase.id}`}
                        >
                          <Mail className="w-4 h-4 mr-2" />
                          {sendChecklistMutation.isPending ? 'Sending...' : 'Send My Checklist'}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
