import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAdminAuth, useResellerAuth } from "@/lib/auth";
import { SessionExpirationProvider } from "@/components/session-expiration-provider";

import AdminLogin from "@/pages/admin-login";
import ResellerLogin from "@/pages/reseller-login";
import ResellerRegister from "@/pages/reseller-register";

import AdminOverview from "@/pages/admin/overview";
import AdminResellers from "@/pages/admin/resellers";
import AdminTokens from "@/pages/admin/tokens";
import AdminUpdates from "@/pages/admin/updates";
import AdminBackup from "@/pages/admin/backup";
import AdminDocs from "@/pages/admin/docs";
import AdminLogs from "@/pages/admin/logs";

import ResellerOverview from "@/pages/reseller/overview";
import ResellerGenerate from "@/pages/reseller/generate";
import ResellerKeys from "@/pages/reseller/keys";
import ResellerProfile from "@/pages/reseller/profile";

import NotFound from "@/pages/not-found";

function AdminRoute({ component: Component }: { component: () => JSX.Element }) {
  const { isAuthenticated } = useAdminAuth();
  
  if (!isAuthenticated) {
    return <Redirect to="/" />;
  }
  
  return <Component />;
}

function ResellerRoute({ component: Component }: { component: () => JSX.Element }) {
  const { isAuthenticated, reseller } = useResellerAuth();
  
  if (!isAuthenticated) {
    return <Redirect to="/reseller/login" />;
  }
  
  if (reseller?.isBanned) {
    return <Redirect to="/reseller/login" />;
  }
  
  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={AdminLogin} />
      <Route path="/reseller/login" component={ResellerLogin} />
      <Route path="/reseller/register" component={ResellerRegister} />
      
      <Route path="/admin">
        <AdminRoute component={AdminOverview} />
      </Route>
      <Route path="/admin/resellers">
        <AdminRoute component={AdminResellers} />
      </Route>
      <Route path="/admin/tokens">
        <AdminRoute component={AdminTokens} />
      </Route>
      <Route path="/admin/logs">
        <AdminRoute component={AdminLogs} />
      </Route>
      <Route path="/admin/updates">
        <AdminRoute component={AdminUpdates} />
      </Route>
      <Route path="/admin/backup">
        <AdminRoute component={AdminBackup} />
      </Route>
      <Route path="/admin/docs">
        <AdminRoute component={AdminDocs} />
      </Route>
      
      <Route path="/reseller">
        <ResellerRoute component={ResellerOverview} />
      </Route>
      <Route path="/reseller/generate">
        <ResellerRoute component={ResellerGenerate} />
      </Route>
      <Route path="/reseller/keys">
        <ResellerRoute component={ResellerKeys} />
      </Route>
      <Route path="/reseller/profile">
        <ResellerRoute component={ResellerProfile} />
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SessionExpirationProvider>
          <div className="dark min-h-screen bg-background text-foreground">
            <Router />
          </div>
          <Toaster />
        </SessionExpirationProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
