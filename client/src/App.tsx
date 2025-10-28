import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import ActivityDetail from "@/pages/activity-detail";
import Favorites from "@/pages/favorites";
import Admin from "@/pages/admin";
import Packages from "@/pages/packages";
import Checkout from "@/pages/checkout";
import Suggest from "@/pages/suggest";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {/* Show landing page when loading or not authenticated */}
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          {/* Authenticated routes */}
          <Route path="/" component={Home} />
          <Route path="/activity/:id" component={ActivityDetail} />
          <Route path="/favorites" component={Favorites} />
          <Route path="/packages" component={Packages} />
          <Route path="/checkout" component={Checkout} />
          <Route path="/suggest" component={Suggest} />
          <Route path="/admin" component={Admin} />
        </>
      )}
      
      {/* 404 fallback */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
