import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import CustomerAuth from "./pages/CustomerAuth";
import CustomerOrderHistory from "./pages/CustomerOrderHistory";
import Dashboard from "./pages/Dashboard";
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import CafeOwnerDashboard from "./pages/CafeOwnerDashboard";
import StaffDashboard from "./pages/StaffDashboard";
import PublicMenu from "./pages/PublicMenu";
import AdvertisementPlatform from "./pages/AdvertisementPlatform";
import Unauthorized from "./pages/Unauthorized";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/customer-auth" element={<CustomerAuth />} />
            <Route path="/customer-orders" element={
              <ProtectedRoute requiredRole="customer">
                <CustomerOrderHistory />
              </ProtectedRoute>
            } />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/menu/:cafeId/:tableId" element={<PublicMenu />} />
            <Route path="/advertisement" element={<AdvertisementPlatform />} />
            <Route path="/admin" element={
              <ProtectedRoute requiredRole="super_admin">
                <SuperAdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="/cafe-owner" element={
              <ProtectedRoute requiredRole="cafe_owner">
                <CafeOwnerDashboard />
              </ProtectedRoute>
            } />
            <Route path="/staff" element={
              <ProtectedRoute requiredRole="staff">
                <StaffDashboard />
              </ProtectedRoute>
            } />
            <Route path="/unauthorized" element={<Unauthorized />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
