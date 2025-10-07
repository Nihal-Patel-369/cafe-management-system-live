import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useEffect } from 'react';

export default function Dashboard() {
  const { profile, loading, user } = useAuth();

  useEffect(() => {
    console.log('Dashboard render - Loading:', loading, 'User:', !!user, 'Profile:', profile);
  }, [loading, user, profile]);

  // Show loading state
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // No user means not authenticated
  if (!user) {
    console.log('Dashboard - No user, redirecting to auth');
    return <Navigate to="/auth" replace />;
  }

  // No profile yet, but user exists - wait a bit more or show error
  if (!profile) {
    console.log('Dashboard - User exists but no profile found');
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  console.log('Dashboard - Checking role redirect for:', profile.role);

  // Redirect based on role
  switch (profile.role) {
    case 'super_admin':
      console.log('Dashboard - Redirecting to admin dashboard');
      return <Navigate to="/admin" replace />;
    
    case 'cafe_owner':
      console.log('Dashboard - Redirecting to cafe owner dashboard');
      return <Navigate to="/cafe-owner" replace />;
    
    case 'staff':
      console.log('Dashboard - Redirecting to staff dashboard');
      return <Navigate to="/staff" replace />;
    
    case 'customer':
      console.log('Dashboard - Redirecting customer to orders page');
      // Check if there's a return URL (e.g., from menu page)
      const returnUrl = localStorage.getItem('returnUrl');
      if (returnUrl) {
        localStorage.removeItem('returnUrl');
        return <Navigate to={returnUrl} replace />;
      }
      return <Navigate to="/customer-orders" replace />;
    
    default:
      // Unknown role - show error
      console.log('Dashboard - Unknown role:', profile.role);
      return (
        <div className="min-h-screen bg-background p-6">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-3xl font-bold mb-4">Access Error</h1>
            <p className="text-muted-foreground mb-4">Your account role ({profile.role}) is not recognized.</p>
            <p>Please contact support for assistance.</p>
          </div>
        </div>
      );
  }
}