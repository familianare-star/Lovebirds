import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckCircle2, XCircle, Loader2, Building2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

export default function ClaimVerifyPage() {
  const [, setLocation] = useLocation();
  const [verificationStatus, setVerificationStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [prospectId, setProspectId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  // Get token from URL query params
  const searchParams = new URLSearchParams(window.location.search);
  const token = searchParams.get('token');

  const verifyMutation = useMutation({
    mutationFn: async (token: string) => {
      return await apiRequest("POST", "/api/claim-business/verify", { token });
    },
    onSuccess: (data: any) => {
      setVerificationStatus('success');
      setProspectId(data.prospectId);
      // Redirect to partner setup after 3 seconds
      setTimeout(() => {
        setLocation('/partner-setup');
      }, 3000);
    },
    onError: (error: any) => {
      setVerificationStatus('error');
      setErrorMessage(error.message || "Invalid or expired verification link");
    },
  });

  useEffect(() => {
    if (token) {
      verifyMutation.mutate(token);
    } else {
      setVerificationStatus('error');
      setErrorMessage("No verification token provided");
    }
  }, [token]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full p-8">
        <div className="text-center">
          {verificationStatus === 'verifying' && (
            <>
              <Loader2 className="w-16 h-16 mx-auto mb-4 text-primary animate-spin" />
              <h1 className="font-serif text-2xl font-bold mb-2">Verifying Your Claim</h1>
              <p className="text-muted-foreground">Please wait while we verify your business claim...</p>
            </>
          )}

          {verificationStatus === 'success' && (
            <>
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-10 h-10 text-primary" />
              </div>
              <h1 className="font-serif text-2xl font-bold mb-2 text-primary">
                Claim Verified!
              </h1>
              <p className="text-muted-foreground mb-6">
                Your business claim has been successfully verified. You're now being redirected to complete your partner setup.
              </p>
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Redirecting to partner setup...</span>
              </div>
            </>
          )}

          {verificationStatus === 'error' && (
            <>
              <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <XCircle className="w-10 h-10 text-destructive" />
              </div>
              <h1 className="font-serif text-2xl font-bold mb-2">Verification Failed</h1>
              <p className="text-muted-foreground mb-6">{errorMessage}</p>
              <div className="flex flex-col gap-3">
                <Button
                  onClick={() => setLocation('/claim-business')}
                  data-testid="button-retry-claim"
                >
                  <Building2 className="w-4 h-4 mr-2" />
                  Try Again
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setLocation('/')}
                  data-testid="button-back-home"
                >
                  Back to Home
                </Button>
              </div>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
