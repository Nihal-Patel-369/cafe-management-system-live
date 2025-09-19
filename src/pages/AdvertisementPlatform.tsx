import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Trophy, Users, ShoppingCart, TrendingUp, Star, MapPin, Phone, Mail, DollarSign } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

// Component for specific cafe advertisement form
function SpecificCafeAdForm({ cafeId, cafeName }: { cafeId: string; cafeName: string }) {
  const [form, setForm] = useState({
    business_name: '',
    business_contact: '',
    business_email: '',
    message: '',
    offered_amount: '',
    duration_days: '30'
  });
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      // First create advertisement
      const { data: adData, error: adError } = await supabase
        .from('advertisements')
        .insert({
          business_name: form.business_name,
          business_contact: form.business_contact,
          business_email: form.business_email,
          advertisement_content: form.message,
          budget_amount: parseFloat(form.offered_amount),
          target_cafes: [cafeId],
          status: 'approved'
        })
        .select()
        .single();

      if (adError) throw adError;

      // Then create the specific message
      const { error: messageError } = await supabase
        .from('advertisement_messages')
        .insert({
          advertisement_id: adData.id,
          cafe_id: cafeId,
          message: form.message,
          offered_amount: parseFloat(form.offered_amount),
          duration_days: parseInt(form.duration_days)
        });

      if (messageError) throw messageError;

      toast({
        title: 'Request Sent!',
        description: `Your advertisement request has been sent to ${cafeName}. They will receive your message and can respond directly.`
      });

      setForm({
        business_name: '',
        business_contact: '',
        business_email: '',
        message: '',
        offered_amount: '',
        duration_days: '30'
      });
    } catch (error) {
      console.error('Error sending advertisement request:', error);
      toast({
        title: 'Error',
        description: 'Failed to send advertisement request.',
        variant: 'destructive'
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="business_name">Business Name</Label>
          <Input
            id="business_name"
            value={form.business_name}
            onChange={(e) => setForm({ ...form, business_name: e.target.value })}
            required
          />
        </div>
        <div>
          <Label htmlFor="offered_amount">Offered Amount (₹)</Label>
          <Input
            id="offered_amount"
            type="number"
            value={form.offered_amount}
            onChange={(e) => setForm({ ...form, offered_amount: e.target.value })}
            required
          />
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="business_contact">Contact Number</Label>
          <Input
            id="business_contact"
            value={form.business_contact}
            onChange={(e) => setForm({ ...form, business_contact: e.target.value })}
            required
          />
        </div>
        <div>
          <Label htmlFor="business_email">Email</Label>
          <Input
            id="business_email"
            type="email"
            value={form.business_email}
            onChange={(e) => setForm({ ...form, business_email: e.target.value })}
            required
          />
        </div>
      </div>
      <div>
        <Label htmlFor="duration_days">Duration (Days)</Label>
        <Input
          id="duration_days"
          type="number"
          value={form.duration_days}
          onChange={(e) => setForm({ ...form, duration_days: e.target.value })}
          min="1"
          required
        />
      </div>
      <div>
        <Label htmlFor="message">Advertisement Message</Label>
        <Textarea
          id="message"
          placeholder={`Describe your advertisement requirements for ${cafeName}...`}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          rows={4}
          required
        />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Sending...' : 'Send Request'}
        </Button>
      </DialogFooter>
    </form>
  );
}

interface CafeStats {
  id: string;
  name: string;
  address: string;
  total_orders: number;
  total_revenue: number;
  avg_order_value: number;
  customer_count: number;
  rating: number;
  rank: number;
  show_revenue_publicly?: boolean;
}

interface AdvertisementForm {
  business_name: string;
  business_contact: string;
  business_email: string;
  advertisement_content: string;
  budget_amount: string;
}

export default function AdvertisementPlatform() {
  const [cafeStats, setCafeStats] = useState<CafeStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdvertiseForm, setShowAdvertiseForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  const [form, setForm] = useState<AdvertisementForm>({
    business_name: '',
    business_contact: '',
    business_email: '',
    advertisement_content: '',
    budget_amount: ''
  });

  const fetchCafeStats = async () => {
    try {
      setLoading(true);

      // Fetch cafe data with order statistics
      const { data: cafes, error: cafesError } = await supabase
        .from('cafes')
        .select(`
          id,
          name,
          address,
          show_revenue_publicly,
          orders (
            id,
            total_amount,
            status
          )
        `)
        .eq('is_active', true);

      if (cafesError) throw cafesError;

      // Calculate statistics for each cafe
      const statsData: CafeStats[] = cafes.map((cafe: any) => {
        const completedOrders = cafe.orders.filter((order: any) => 
          order.status === 'completed'
        );
        
        const totalOrders = completedOrders.length;
        // Only calculate revenue if cafe allows public display
        const totalRevenue = cafe.show_revenue_publicly 
          ? completedOrders.reduce((sum: number, order: any) => 
              sum + parseFloat(order.total_amount || 0), 0
            )
          : 0;
        const avgOrderValue = (totalOrders > 0 && cafe.show_revenue_publicly) ? totalRevenue / totalOrders : 0;
        
        // Simulate customer count and rating (in real app, this would come from actual data)
        const customerCount = Math.floor(totalOrders * 0.8); // Assuming some repeat customers
        const rating = Math.min(5, Math.max(3, 3 + (totalOrders / 100))); // Simple rating calculation
        
        return {
          id: cafe.id,
          name: cafe.name,
          address: cafe.address || 'Address not provided',
          total_orders: totalOrders,
          total_revenue: totalRevenue,
          avg_order_value: avgOrderValue,
          customer_count: customerCount,
          rating: rating,
          rank: 0, // Will be set after sorting
          show_revenue_publicly: cafe.show_revenue_publicly
        };
      });

      // Sort by total orders first, then by revenue for those showing revenue publicly
      const sortedStats = statsData
        .sort((a, b) => {
          // Primary sort by total orders
          if (b.total_orders !== a.total_orders) {
            return b.total_orders - a.total_orders;
          }
          // Secondary sort by revenue for cafes showing revenue publicly
          if (a.show_revenue_publicly && b.show_revenue_publicly) {
            return b.total_revenue - a.total_revenue;
          }
          return 0;
        })
        .map((cafe, index) => ({ ...cafe, rank: index + 1 }));

      setCafeStats(sortedStats);
    } catch (error) {
      console.error('Error fetching cafe stats:', error);
      toast({
        title: 'Error',
        description: 'Failed to load cafe statistics.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCafeStats();
  }, []);

  const handleSubmitAdvertisement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const { error } = await supabase
        .from('advertisements')
        .insert({
          business_name: form.business_name,
          business_contact: form.business_contact,
          business_email: form.business_email,
          advertisement_content: form.advertisement_content,
          budget_amount: parseFloat(form.budget_amount)
        });

      if (error) throw error;

      toast({
        title: 'Advertisement Submitted!',
        description: 'Your advertisement request has been submitted for review. We will contact you soon.'
      });

      setForm({
        business_name: '',
        business_contact: '',
        business_email: '',
        advertisement_content: '',
        budget_amount: ''
      });
      setShowAdvertiseForm(false);
    } catch (error) {
      console.error('Error submitting advertisement:', error);
      toast({
        title: 'Error',
        description: 'Failed to submit advertisement request.',
        variant: 'destructive'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getRankBadgeColor = (rank: number) => {
    if (rank === 1) return 'bg-yellow-500 text-yellow-50';
    if (rank === 2) return 'bg-gray-400 text-gray-50';
    if (rank === 3) return 'bg-amber-600 text-amber-50';
    return 'bg-slate-500 text-slate-50';
  };

  const getRankIcon = (rank: number) => {
    if (rank <= 3) return <Trophy className="h-4 w-4" />;
    return <Star className="h-4 w-4" />;
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          <Skeleton className="h-20 w-full" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-64" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
      <div className="container mx-auto px-4 py-6 sm:py-8">
      <div className="space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Cafe Advertisement Platform
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Discover top-performing cafes and advertise your business in the most successful locations
          </p>
          
          <Dialog open={showAdvertiseForm} onOpenChange={setShowAdvertiseForm}>
            <DialogTrigger asChild>
              <Button size="lg" className="mt-4">
                <DollarSign className="mr-2 h-5 w-5" />
                Advertise Your Business
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] mx-4 sm:mx-0 max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Submit Advertisement Request</DialogTitle>
                <DialogDescription>
                  Fill out the form below to advertise your business in our partner cafes
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmitAdvertisement} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="business_name">Business Name</Label>
                    <Input
                      id="business_name"
                      value={form.business_name}
                      onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="budget_amount">Budget Amount (₹)</Label>
                    <Input
                      id="budget_amount"
                      type="number"
                      value={form.budget_amount}
                      onChange={(e) => setForm({ ...form, budget_amount: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="business_contact">Contact Number</Label>
                    <Input
                      id="business_contact"
                      value={form.business_contact}
                      onChange={(e) => setForm({ ...form, business_contact: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="business_email">Email</Label>
                    <Input
                      id="business_email"
                      type="email"
                      value={form.business_email}
                      onChange={(e) => setForm({ ...form, business_email: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="advertisement_content">Advertisement Details</Label>
                  <Textarea
                    id="advertisement_content"
                    placeholder="Describe your advertisement requirements, target audience, and any specific preferences..."
                    value={form.advertisement_content}
                    onChange={(e) => setForm({ ...form, advertisement_content: e.target.value })}
                    rows={4}
                    required
                  />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? 'Submitting...' : 'Submit Request'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Overall Statistics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Cafes</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{cafeStats.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {cafeStats.reduce((sum, cafe) => sum + cafe.total_orders, 0)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ₹{cafeStats
                  .filter(cafe => cafe.show_revenue_publicly)
                  .reduce((sum, cafe) => sum + cafe.total_revenue, 0)
                  .toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                From cafes sharing revenue data
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {cafeStats.reduce((sum, cafe) => sum + cafe.customer_count, 0)}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Cafe Leaderboard */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-500" />
              Cafe Performance Leaderboard
            </CardTitle>
            <CardDescription>
              Rankings based on revenue, orders, and customer engagement
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {cafeStats.map((cafe) => (
                <Card key={cafe.id} className="relative">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{cafe.name}</CardTitle>
                      <Badge className={`${getRankBadgeColor(cafe.rank)} flex items-center gap-1`}>
                        {getRankIcon(cafe.rank)}
                        #{cafe.rank}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      {cafe.address}
                    </div>
                  </CardHeader>
                   <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <ShoppingCart className="h-3 w-3" />
                          Orders
                        </div>
                        <div className="font-semibold">{cafe.total_orders}</div>
                      </div>
                      {cafe.show_revenue_publicly ? (
                        <div>
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <TrendingUp className="h-3 w-3" />
                            Revenue
                          </div>
                          <div className="font-semibold">₹{cafe.total_revenue.toLocaleString()}</div>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <TrendingUp className="h-3 w-3" />
                            Revenue
                          </div>
                          <div className="font-semibold text-muted-foreground">Private</div>
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Users className="h-3 w-3" />
                          Customers
                        </div>
                        <div className="font-semibold">{cafe.customer_count}</div>
                      </div>
                      <div>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Star className="h-3 w-3" />
                          Rating
                        </div>
                        <div className="font-semibold">{cafe.rating.toFixed(1)}/5</div>
                      </div>
                    </div>
                    {cafe.show_revenue_publicly ? (
                      <div className="pt-2 border-t">
                        <div className="text-xs text-muted-foreground">Avg Order Value</div>
                        <div className="font-semibold">₹{cafe.avg_order_value.toFixed(0)}</div>
                      </div>
                    ) : (
                      <div className="pt-2 border-t">
                        <div className="text-xs text-muted-foreground">Avg Order Value</div>
                        <div className="font-semibold text-muted-foreground">Private</div>
                      </div>
                    )}
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button size="sm" variant="outline" className="w-full mt-2">
                          <Mail className="mr-2 h-4 w-4" />
                          Send Advertisement Request
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[500px]">
                        <DialogHeader>
                          <DialogTitle>Send Advertisement Request to {cafe.name}</DialogTitle>
                          <DialogDescription>
                            Send a personalized advertisement request to this cafe
                          </DialogDescription>
                        </DialogHeader>
                        <SpecificCafeAdForm cafeId={cafe.id} cafeName={cafe.name} />
                      </DialogContent>
                    </Dialog>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Advertisement Info */}
        <Card className="bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
          <CardHeader>
            <CardTitle>Why Advertise With Us?</CardTitle>
            <CardDescription>
              Reach thousands of customers through our network of high-performing cafes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary mb-2">
                  {cafeStats.reduce((sum, cafe) => sum + cafe.customer_count, 0)}+
                </div>
                <div className="text-sm text-muted-foreground">Monthly Customers</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-primary mb-2">{cafeStats.length}+</div>
                <div className="text-sm text-muted-foreground">Partner Cafes</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-primary mb-2">
                  {cafeStats.reduce((sum, cafe) => sum + cafe.total_orders, 0)}+
                </div>
                <div className="text-sm text-muted-foreground">Monthly Orders</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}