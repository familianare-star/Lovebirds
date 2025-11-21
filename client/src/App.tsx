import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { useAnalytics } from "@/hooks/use-analytics";
import { initGA } from "@/lib/analytics";
import { useEffect } from "react";
import { extractTokenFromHash, setAuthToken } from "@/lib/authToken";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import ActivityDetail from "@/pages/activity-detail";
import Favorites from "@/pages/favorites";
import Admin from "@/pages/admin";
import Packages from "@/pages/packages";
import PackageDetail from "@/pages/package-detail";
import Checkout from "@/pages/checkout";
import Suggest from "@/pages/suggest";
import Partners from "@/pages/partners";
import Blog from "@/pages/blog";
import Profile from "@/pages/profile";
import Quiz from "@/pages/quiz";
import Card from "@/pages/card";
import Rewards from "@/pages/rewards";
import SharedWishlist from "@/pages/shared-wishlist";
import Wishlist from "@/pages/wishlist";
import PartnerDashboard from "@/pages/partner-dashboard-simple";
import PartnerSetup from "@/pages/partner-setup";
import PartnerAnalytics from "@/pages/partner-analytics";
import PartnerCampaigns from "@/pages/partner-campaigns";
import PartnerCommunications from "@/pages/partner-communications";
import PartnerMilestones from "@/pages/partner-milestones";
import TermsOfService from "@/pages/terms-of-service";
import PrivacyPolicy from "@/pages/privacy-policy";
import Premium from "@/pages/premium";
import Purchases from "@/pages/purchases";
import Checklist from "@/pages/checklist";
import Collection from "@/pages/collection";
import AdminPayouts from "@/pages/admin-payouts";
import Gifts from "@/pages/gifts";
import AdminGifts from "@/pages/admin-gifts";
import AdminEmergency from "@/pages/admin-emergency";
import AdminUsers from "@/pages/admin-users";
import MyCollections from "@/pages/my-collections";
import Itineraries from "@/pages/itineraries";
import ItineraryDetail from "@/pages/itinerary-detail";
import MysteryDates from "@/pages/mystery-dates";
import ClaimBusiness from "@/pages/claim-business";
import ClaimVerify from "@/pages/claim-verify";
import { AIChatbot } from "@/components/ai-chatbot";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();
  useAnalytics();

  return (
    <Switch>
      {/* Public routes available to everyone */}
      <Route path="/card" component={Card} />
      <Route path="/claim-business" component={ClaimBusiness} />
      <Route path="/claim-business/verify" component={ClaimVerify} />
      <Route path="/partners" component={Partners} />
      <Route path="/partnership" component={Partners} />
      <Route path="/partner" component={Partners} />
      <Route path="/blog" component={Blog} />
      <Route path="/wishlist/:shareToken" component={SharedWishlist} />
      <Route path="/checklist/:token" component={Checklist} />
      <Route path="/collection/:token" component={Collection} />
      <Route path="/suggest" component={Suggest} />
      <Route path="/terms" component={TermsOfService} />
      <Route path="/privacy" component={PrivacyPolicy} />
      {/* Hidden features - backend intact */}
      {/* <Route path="/premium" component={Premium} /> */}
      <Route path="/partner-setup" component={PartnerSetup} />
      <Route path="/partner-dashboard" component={PartnerDashboard} />
      <Route path="/partner/analytics" component={PartnerAnalytics} />
      <Route path="/partner/campaigns" component={PartnerCampaigns} />
      <Route path="/partner/communications" component={PartnerCommunications} />
      <Route path="/partner/milestones" component={PartnerMilestones} />
      <Route path="/admin-emergency" component={AdminEmergency} />
      <Route path="/admin" component={Admin} />
      <Route path="/admin/users" component={AdminUsers} />
      <Route path="/admin/payouts" component={AdminPayouts} />
      <Route path="/admin/gifts" component={AdminGifts} />
      
      {/* Main route: Landing page for unauthenticated, Home for authenticated */}
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          {/* Authenticated routes - require login */}
          <Route path="/" component={Home} />
          <Route path="/quiz" component={Quiz} />
          <Route path="/activity/:id" component={ActivityDetail} />
          <Route path="/purchases" component={Purchases} />
          <Route path="/favorites" component={Favorites} />
          <Route path="/wishlist" component={Wishlist} />
          <Route path="/my-collections" component={MyCollections} />
          {/* Hidden features - backend intact */}
          {/* <Route path="/itineraries/:id" component={ItineraryDetail} /> */}
          {/* <Route path="/itineraries" component={Itineraries} /> */}
          {/* <Route path="/mystery-dates" component={MysteryDates} /> */}
          {/* <Route path="/rewards" component={Rewards} /> */}
          <Route path="/packages" component={Packages} />
          <Route path="/package/:id" component={PackageDetail} />
          <Route path="/gifts" component={Gifts} />
          <Route path="/checkout" component={Checkout} />
          <Route path="/profile" component={Profile} />
        </>
      )}
      
      {/* 404 fallback */}
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const { isAuthenticated } = useAuth();
  
  return (
    <>
      <Router />
      {isAuthenticated && <AIChatbot />}
    </>
  );
}

function App() {
  useEffect(() => {
    // Initialize Google Analytics
    if (import.meta.env.VITE_GA_MEASUREMENT_ID) {
      initGA();
    }
    
    // Extract auth token from URL hash (Safari fallback when cookies blocked)
    // This runs after OAuth redirect when Safari can't use cookies
    const token = extractTokenFromHash();
    if (token) {
      setAuthToken(token);
      console.log('[App] Auth token extracted from URL and stored');
      // Invalidate queries to refetch with new auth token
      queryClient.invalidateQueries();
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <AppContent />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
