import { Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { Download, Smartphone, Store, QrCode, CreditCard, ChefHat, LayoutDashboard, Utensils, Zap, Users } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';

const Index = () => {
  const { user, loading } = useAuth();
  const [deferredPrompt, setDeferredPrompt] = useState<Event | null>(null);
  const [showInstallButton, setShowInstallButton] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallButton(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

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

    (deferredPrompt as any).prompt();
    const { outcome } = await (deferredPrompt as any).userChoice;
    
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
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center relative">
          <div className="absolute inset-0 animate-ping rounded-full bg-primary/20 blur-xl"></div>
          <div className="relative animate-spin rounded-full h-12 w-12 border-b-4 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground font-medium animate-pulse">Loading Cafe Quest...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const fadeIn = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6 } }
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden font-sans">
      {/* Dynamic Background */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-primary/30 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob"></div>
        <div className="absolute top-0 -right-4 w-72 h-72 bg-amber-400/20 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-orange-400/20 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob animation-delay-4000"></div>
      </div>

      <div className="container mx-auto px-4 py-20 relative z-10">
        <motion.div 
          initial="hidden"
          animate="visible"
          variants={fadeIn}
          className="text-center mb-20 max-w-4xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-medium mb-8 border border-primary/20 backdrop-blur-sm shadow-sm">
            <Zap className="h-4 w-4" />
            <span>The Future of Cafe Management</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold mb-6 tracking-tight leading-tight font-heading">
            Transform Your <span className="text-gradient">Cafe Experience</span>
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
            The all-in-one platform to digitize menus, streamline orders, and delight your customers with lightning-fast service.
          </p>
          
          {showInstallButton && (
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="mb-10 p-6 glass border-primary/20 rounded-2xl max-w-2xl mx-auto shadow-lg relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-center gap-3 mb-3">
                  <div className="p-3 bg-primary/10 rounded-full">
                    <Smartphone className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="text-2xl font-bold font-heading">Install Mobile App</h3>
                </div>
                <p className="text-muted-foreground mb-6 text-lg">
                  Get the best experience! Install our app on your phone for offline access and faster performance.
                </p>
                <Button size="lg" onClick={handleInstallClick} className="gap-2 h-14 px-8 text-lg rounded-full shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all duration-300">
                  <Download className="h-6 w-6" />
                  Download App Now
                </Button>
              </div>
            </motion.div>
          )}

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button asChild size="lg" className="h-14 px-8 text-lg rounded-full shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-1 transition-all duration-300 w-full sm:w-auto">
              <a href="/auth">Get Started Free</a>
            </Button>
            <Button asChild variant="outline" size="lg" className="h-14 px-8 text-lg rounded-full bg-background/50 backdrop-blur-sm border-2 hover:bg-accent/50 hover:-translate-y-1 transition-all duration-300 w-full sm:w-auto">
              <a href="/customer-auth">Track Your Orders</a>
            </Button>
            {!showInstallButton && (
              <Button variant="ghost" size="lg" onClick={handleInstallClick} className="h-14 px-8 text-lg rounded-full gap-2 hover:bg-primary/10 hover:text-primary transition-colors w-full sm:w-auto">
                <Download className="h-5 w-5" />
                Install App
              </Button>
            )}
          </div>
        </motion.div>

        <motion.div 
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto mb-24"
        >
          {[
            {
              title: "Digital QR Menus",
              desc: "Create beautiful digital menus. Customers scan and order directly from their phones instantly.",
              icon: QrCode,
              color: "text-blue-500",
              bg: "bg-blue-500/10"
            },
            {
              title: "Smart Kitchen Display",
              desc: "Real-time order synchronization. Track prep status and manage kitchen workflow seamlessly.",
              icon: ChefHat,
              color: "text-orange-500",
              bg: "bg-orange-500/10"
            },
            {
              title: "Integrated Payments",
              desc: "Accept payments effortlessly with built-in Razorpay integration for every individual cafe.",
              icon: CreditCard,
              color: "text-emerald-500",
              bg: "bg-emerald-500/10"
            }
          ].map((feature, i) => (
            <motion.div key={i} variants={fadeIn} whileHover={{ y: -5 }}>
              <Card className="h-full glass border-border/50 hover:border-primary/30 transition-all duration-300 overflow-hidden group">
                <CardHeader>
                  <div className={`w-14 h-14 rounded-2xl ${feature.bg} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                    <feature.icon className={`h-7 w-7 ${feature.color}`} />
                  </div>
                  <CardTitle className="text-2xl font-heading">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base text-muted-foreground/80 leading-relaxed">
                    {feature.desc}
                  </CardDescription>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>

        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={fadeIn}
          className="text-center"
        >
          <h2 className="text-4xl font-bold mb-4 font-heading">Powerful Portals for Everyone</h2>
          <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto">Tailored experiences designed specifically for your entire ecosystem.</p>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto text-left">
            {[
              { role: "Super Admin", desc: "Global platform management, cafe approvals, and subscription handling.", icon: LayoutDashboard },
              { role: "Cafe Owner", desc: "Complete control over menus, analytics, staff, and order management.", icon: Store },
              { role: "Staff Member", desc: "Dedicated views for order processing and kitchen workflow tracking.", icon: Utensils },
              { role: "Customer", desc: "Browse menus, place orders, and track history from a beautiful app.", icon: Users, action: true }
            ].map((persona, i) => (
              <motion.div key={i} whileHover={{ scale: 1.02 }} className="h-full">
                <Card className="h-full bg-card/50 backdrop-blur-sm border-border/50 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300">
                  <CardHeader>
                    <persona.icon className="h-8 w-8 text-primary mb-4" />
                    <CardTitle className="text-xl font-heading">{persona.role}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col h-[calc(100%-100px)]">
                    <CardDescription className="text-base flex-grow">
                      {persona.desc}
                    </CardDescription>
                    {persona.action && (
                      <div className="mt-6">
                        <Button asChild variant="outline" className="w-full rounded-xl hover:bg-primary hover:text-primary-foreground transition-colors">
                          <a href="/customer-auth">Access Portal</a>
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Index;
