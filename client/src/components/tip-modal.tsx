import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Heart, DollarSign } from "lucide-react";

interface TipModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collectionId: string;
  collectionName: string;
  onComplete: () => void;
}

interface TipSettings {
  id: string;
  presetAmountsCents: number[];
  updatedAt: string;
}

export function TipModal({ open, onOpenChange, collectionId, collectionName, onComplete }: TipModalProps) {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState("");
  const { toast } = useToast();

  const { data: tipSettings } = useQuery<TipSettings>({
    queryKey: ["/api/tip-settings"],
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  const presetAmounts = tipSettings?.presetAmountsCents || [500, 1000, 2000]; // Fallback to default values

  const tipMutation = useMutation({
    mutationFn: async (amountCents: number) => {
      const response = await apiRequest('POST', `/api/collections/${collectionId}/tip`, {
        amountCents,
      });
      return await response.json();
    },
    onSuccess: (data: { url: string }) => {
      window.location.href = data.url;
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to process tip. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleTip = () => {
    const amount = selectedAmount || (customAmount ? Math.round(parseFloat(customAmount) * 100) : null);
    
    if (!amount || amount < 100) {
      toast({
        title: "Invalid amount",
        description: "Tip amount must be at least $1.00",
        variant: "destructive",
      });
      return;
    }

    tipMutation.mutate(amount);
  };

  const handleSkip = () => {
    onOpenChange(false);
    onComplete();
  };

  const handlePresetClick = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount("");
  };

  const handleCustomAmountChange = (value: string) => {
    setCustomAmount(value);
    setSelectedAmount(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-primary" />
            Support Lovebirds
          </DialogTitle>
          <DialogDescription>
            Your collection "{collectionName}" has been created! Consider leaving a tip to help us keep creating amazing date experiences.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label className="text-sm font-medium mb-3 block">Choose an amount</Label>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {presetAmounts.map((amount) => (
                <Button
                  key={amount}
                  type="button"
                  variant={selectedAmount === amount ? "default" : "outline"}
                  onClick={() => handlePresetClick(amount)}
                  className="h-12"
                  data-testid={`button-tip-${amount / 100}`}
                >
                  ${(amount / 100).toFixed(2)}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="custom-amount" className="text-sm font-medium mb-2 block">
              Or enter a custom amount
            </Label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="custom-amount"
                type="number"
                min="1"
                step="0.01"
                value={customAmount}
                onChange={(e) => handleCustomAmountChange(e.target.value)}
                placeholder="25.00"
                className="pl-9"
                data-testid="input-custom-tip"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleSkip}
              className="flex-1"
              data-testid="button-skip-tip"
            >
              Skip
            </Button>
            <Button
              type="button"
              onClick={handleTip}
              disabled={tipMutation.isPending || (!selectedAmount && !customAmount)}
              className="flex-1"
              data-testid="button-submit-tip"
            >
              {tipMutation.isPending ? "Processing..." : "Leave Tip"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
