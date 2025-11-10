import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Building2, CheckCircle, Loader2, AlertCircle } from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import logoUrl from "@assets/generated_images/Lovebirds_heart_logo_transparent_3f490442.png";

export default function PartnerSetup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isCompleting, setIsCompleting] = useState(true);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    // Get token from URL
    const params = new URLSearchParams(window.location.search);
    const onboardingToken = params.get('token');
    
    if (!onboardingToken) {
      // No token, redirect to partners page
      toast({
        title: "Invalid access",
        description: "Please complete the partner signup process first",
        variant: "destructive",
      });
      setLocation("/partners");
      return;
    }
    
    setToken(onboardingToken);
    
    // Automatically complete the setup
    completeSetup(onboardingToken);
  }, []);

  const completeSetup = async (onboardingToken: string) => {
    try {
      await apiRequest("POST", "/api/partner/complete", {
        token: onboardingToken,
      });

      setIsComplete(true);
      setIsCompleting(false);
      toast({
        title: "Welcome to Lovebirds Partners!",
        description: "Your partner account has been created successfully",
      });
    } catch (error: any) {
      setError(error?.message || "Failed to complete partner setup");
      setIsCompleting(false);
      toast({
        title: "Setup failed",
        description: error?.message || "Failed to complete partner setup",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        {/* Header */}
        <div className="flex items-center gap-2 justify-center mb-8">
          <img src={logoUrl} alt="Lovebirds" className="w-10 h-10" />
          <span className="font-serif text-xl font-semibold">Lovebirds</span>
        </div>

        {/* Loading State */}
        {isCompleting && (
          <>
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
            <h1 className="font-serif text-3xl font-semibold mb-4">Setting Up Your Account...</h1>
            <p className="text-lg text-muted-foreground">
              Please wait while we finalize your partner account.
            </p>
          </>
        )}

        {/* Success State */}
        {isComplete && !error && (
          <>
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-8 h-8 text-primary" />
            </div>
            <h1 className="font-serif text-3xl font-semibold mb-4">Welcome to Lovebirds Partners!</h1>
            <p className="text-lg text-muted-foreground mb-8">
              Your partner account has been set up successfully. You can now access your partner dashboard to manage your listings and track performance.
            </p>
            <Button 
              onClick={() => setLocation("/partner-dashboard")} 
              size="lg"
              data-testid="button-go-to-dashboard"
            >
              Go to Partner Dashboard
            </Button>
          </>
        )}

        {/* Error State */}
        {error && !isCompleting && (
          <>
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-8 h-8 text-destructive" />
            </div>
            <h1 className="font-serif text-3xl font-semibold mb-4">Setup Failed</h1>
            <p className="text-lg text-muted-foreground mb-8">
              {error}
            </p>
            <div className="flex gap-4 justify-center">
              <Button 
                onClick={() => token && completeSetup(token)} 
                size="lg"
                variant="default"
              >
                Try Again
              </Button>
              <Button 
                onClick={() => setLocation("/partners")} 
                size="lg"
                variant="outline"
              >
                Back to Partners
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
