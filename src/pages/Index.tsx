import { Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { Download, Smartphone } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

const Index = () => {
  const { user, loading } = useAuth();
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallButton, setShowInstallButton] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallButton(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    // Check if app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setShowInstallButton(false);
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      toast({
        title: 'Install App',
        description: 'On iOS: Tap Share button → Add to Home Screen. On Android: Use browser menu → Install App',
      });
      return;
    }

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      toast({
        title: 'Success!',
        description: 'App installed successfully',
      });
    }
    
    setDeferredPrompt(null);
    setShowInstallButton(false);
  };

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

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Cafe Manager</h1>
          <p className="text-xl text-muted-foreground mb-8">
            Multi-tenant SaaS platform for modern cafe management
          </p>
          
          {showInstallButton && (
            <div className="mb-8 p-6 bg-primary/5 border border-primary/20 rounded-lg max-w-2xl mx-auto">
              <div className="flex items-center justify-center gap-3 mb-3">
                <Smartphone className="h-8 w-8 text-primary" />
                <h3 className="text-xl font-semibold">Install Mobile App</h3>
              </div>
              <p className="text-muted-foreground mb-4">
                Get the best experience! Install our app on your phone for offline access and faster performance.
              </p>
              <Button size="lg" onClick={handleInstallClick} className="gap-2">
                <Download className="h-5 w-5" />
                Download App
              </Button>
            </div>
          )}

          <div className="flex gap-4 justify-center flex-wrap">
            <Button asChild size="lg">
              <a href="/auth">Get Started</a>
            </Button>
            <Button asChild variant="outline" size="lg">
              <a href="/customer-auth">Track Your Orders</a>
            </Button>
            {!showInstallButton && (
              <Button variant="secondary" size="lg" onClick={handleInstallClick} className="gap-2">
                <Download className="h-5 w-5" />
                Install App
              </Button>
            )}
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Digital Menu & QR Codes</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Create digital menus and generate QR codes for each table. 
                Customers can scan and order directly from their phones.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Real-time Order Management</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Receive orders in real-time, track preparation status, 
                and manage your kitchen workflow efficiently.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Integrated Payments</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Accept payments through Razorpay integration. 
                Each cafe connects their own payment gateway.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        <div className="text-center mt-16">
          <h2 className="text-2xl font-bold mb-4">For Different Roles</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Super Admin</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Platform management, cafe approval, and subscription handling
                </CardDescription>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Cafe Owner</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Menu management, order tracking, staff management, and analytics
                </CardDescription>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Staff</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Order management and kitchen workflow tracking
                </CardDescription>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Customers</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Scan QR codes, browse menus, place orders, and track your order history
                </CardDescription>
                <div className="mt-4">
                  <Button asChild variant="outline" size="sm">
                    <a href="/customer-auth">Access Customer Portal</a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
