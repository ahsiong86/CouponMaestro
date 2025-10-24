import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import NotFound from "@/pages/not-found";
import Templates from "@/pages/templates";
import CreateTemplate from "@/pages/create-template";
import EditTemplate from "@/pages/edit-template";
import UserCoupons from "@/pages/user-coupons";
import Customers from "@/pages/customers";
import CustomerTypeDiscounts from "@/pages/customer-type-discounts";
import Products from "@/pages/products";
import Analytics from "@/pages/analytics";
import RiskControl from "@/pages/risk-control";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Templates} />
      <Route path="/templates/create" component={CreateTemplate} />
      <Route path="/templates/:id/edit" component={EditTemplate} />
      <Route path="/user-coupons" component={UserCoupons} />
      <Route path="/customers" component={Customers} />
      <Route path="/customer-type-discounts" component={CustomerTypeDiscounts} />
      <Route path="/products" component={Products} />
      <Route path="/analytics" component={Analytics} />
      <Route path="/risk-control" component={RiskControl} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <SidebarProvider style={style as React.CSSProperties}>
            <div className="flex h-screen w-full">
              <AppSidebar />
              <div className="flex flex-col flex-1 overflow-hidden">
                <header className="flex items-center justify-between px-6 py-3 border-b bg-background">
                  <SidebarTrigger data-testid="button-sidebar-toggle" />
                  <ThemeToggle />
                </header>
                <main className="flex-1 overflow-auto p-6 bg-background">
                  <div className="max-w-7xl mx-auto">
                    <Router />
                  </div>
                </main>
              </div>
            </div>
          </SidebarProvider>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
