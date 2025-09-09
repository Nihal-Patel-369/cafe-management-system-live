import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function Dashboard() {
  const { profile, loading, signOut } = useAuth();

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
    return <Navigate to="/auth" replace />;
  }

  // Redirect based on role
  if (profile.role === 'super_admin') {
    return <Navigate to="/admin" replace />;
  }
  
  if (profile.role === 'cafe_owner') {
    return <Navigate to="/cafe-owner" replace />;
  }
  
  if (profile.role === 'staff') {
    return <Navigate to="/staff" replace />;
  }

  // For customers or unknown roles
  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">Welcome!</h1>
            <p className="text-muted-foreground">Role: {profile.role}</p>
          </div>
          <Button onClick={signOut} variant="outline">
            Sign Out
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Dashboard</CardTitle>
            <CardDescription>
              Your account is set up as a {profile.role}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p>Email: {profile.email}</p>
            {profile.cafe_id && (
              <p>Cafe ID: {profile.cafe_id}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}