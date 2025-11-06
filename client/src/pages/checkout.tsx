// From javascript_stripe blueprint - adapted for Lovebirds packages
import { useStripe, Elements, PaymentElement, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useEffect, useState } from 'react';
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, CreditCard, Lock } from "lucide-react";
import type { Package } from "@shared/schema";

// Initialize Stripe (from javascript_stripe blueprint)
const stripePublicKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY || import.meta.env.TESTING_VITE_STRIPE_PUBLIC_KEY;
const stripePromise = stripePublicKey 
  ? loadStripe(stripePublicKey)
  : null;

const CheckoutForm = ({ packageData }: { packageData: Package }) => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isProcessing, setIsProcessing] = useState(false);

  const formatPrice = (priceInCents: number) => {
    return `$${(priceInCents / 100).toFixed(2)}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/packages?payment=success`,
      },
    });

    setIsProcessing(false);

    if (error) {
      toast({
        title: "Payment Failed",
        description: error.message || "An error occurred during payment processing",
        variant: "destructive",
      });
    } else {
      toast({
        title: "Payment Successful",
        description: "Thank you for your purchase!",
      });
      setLocation('/packages?payment=success');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            Payment Information
          </CardTitle>
          <CardDescription>
            Enter your payment details to complete the purchase
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <PaymentElement />
          
          <div className="pt-4 border-t">
            <div className="flex items-center justify-between mb-4">
              <span className="text-muted-foreground">Package:</span>
              <span className="font-medium">{packageData.name}</span>
            </div>
            <div className="flex items-center justify-between text-lg font-semibold">
              <span>Total:</span>
              <span className="text-primary">{formatPrice(packageData.price)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <Lock className="w-4 h-4" />
        <span>Secure payment powered by Stripe</span>
      </div>

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => setLocation('/packages')}
          className="flex-1"
          data-testid="button-cancel-checkout"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={!stripe || isProcessing}
          className="flex-1"
          data-testid="button-complete-payment"
        >
          {isProcessing ? "Processing..." : `Pay ${formatPrice(packageData.price)}`}
        </Button>
      </div>
    </form>
  );
};

export default function Checkout() {
  const [, setLocation] = useLocation();
  const [clientSecret, setClientSecret] = useState("");
  const [packageId, setPackageId] = useState("");

  // Get package ID from URL query params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pkgId = params.get('packageId');
    if (!pkgId) {
      setLocation('/packages');
    } else {
      setPackageId(pkgId);
    }
  }, [setLocation]);

  // Fetch package details
  const { data: packageData, isLoading: packageLoading } = useQuery<Package>({
    queryKey: ['/api/packages', packageId],
    enabled: !!packageId,
  });

  // Create payment intent
  useEffect(() => {
    if (!packageId) return;

    apiRequest("POST", "/api/create-payment-intent", { packageId })
      .then((res) => res.json())
      .then((data) => {
        if (data.clientSecret) {
          setClientSecret(data.clientSecret);
        } else {
          throw new Error(data.message || "Failed to initialize payment");
        }
      })
      .catch((error) => {
        console.error("Payment initialization error:", error);
        setLocation('/packages');
      });
  }, [packageId, setLocation]);

  if (!stripePromise) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Payment Unavailable</CardTitle>
            <CardDescription>
              Payment processing is currently unavailable. Please contact support.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setLocation('/packages')} className="w-full" data-testid="button-back-to-packages">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Packages
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (packageLoading || !clientSecret || !packageData) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto px-3 sm:px-6 py-8">
          <Skeleton className="h-8 w-48 mb-6" />
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-40 mb-2" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="max-w-2xl mx-auto px-3 sm:px-6 py-8">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-foreground mb-6">
          Complete Your Purchase
        </h1>

        {/* Package Summary */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="font-serif">{packageData.name}</CardTitle>
            <CardDescription>{packageData.description}</CardDescription>
          </CardHeader>
          {packageData.imageUrl && (
            <CardContent>
              <div className="aspect-video rounded-md overflow-hidden">
                <img
                  src={packageData.imageUrl}
                  alt={packageData.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </CardContent>
          )}
        </Card>

        {/* Payment Form wrapped in Stripe Elements */}
        <Elements stripe={stripePromise} options={{ clientSecret }}>
          <CheckoutForm packageData={packageData} />
        </Elements>
      </main>
    </div>
  );
}
