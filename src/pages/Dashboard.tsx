import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

export default function Dashboard() {
  const { profile, loading } = useAuth();

  console.log('Dashboard - Loading:', loading, 'Profile:', profile);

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

  if (!profile) {
    console.log('Dashboard - No profile, redirecting to auth');
    return <Navigate to="/auth" replace />;
  }

  console.log('Dashboard - Profile role:', profile.role);

  // Redirect based on role
  if (profile.role === 'super_admin') {
    console.log('Dashboard - Redirecting to admin');
    return <Navigate to="/admin" replace />;
  }
  
  if (profile.role === 'cafe_owner') {
    console.log('Dashboard - Redirecting to cafe-owner');
    return <Navigate to="/cafe-owner" replace />;
  }
  
  if (profile.role === 'staff') {
    console.log('Dashboard - Redirecting to staff');
    return <Navigate to="/staff" replace />;
  }

  // For customers or unknown roles - show a basic dashboard
  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-4">Welcome!</h1>
        <p className="text-muted-foreground mb-4">Role: {profile.role}</p>
        <p>Email: {profile.email}</p>
      </div>
    </div>
  );
}