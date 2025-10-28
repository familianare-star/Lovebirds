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

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {/* Landing page shown when not authenticated or loading */}
      {(isLoading || !isAuthenticated) && <Route path="/" component={Landing} />}
      
      {/* Authenticated routes - always registered so direct navigation works */}
      {/* Individual pages handle their own auth checks and redirects */}
      <Route path="/" component={isAuthenticated ? Home : Landing} />
      <Route path="/activity/:id" component={ActivityDetail} />
      <Route path="/favorites" component={Favorites} />
      <Route path="/admin" component={Admin} />
      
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
