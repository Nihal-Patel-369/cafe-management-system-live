import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { CheckCircle } from 'lucide-react';
import { 
  Select as SelectUI, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import CreateCafeForm from '@/components/cafe/CreateCafeForm';
import CafeSettings from '@/components/cafe/CafeSettings';
import MenuManagement from '@/components/menu/MenuManagement';
import MenuSettings from '@/components/menu/MenuSettings';
import TableManagement from '@/components/table/TableManagement';
import AdvertisementRequests from '@/components/cafe/AdvertisementRequests';
import SpecificAdMessages from '@/components/cafe/SpecificAdMessages';
import OrderReports from '@/components/reports/OrderReports';
import StaffManagement from '@/components/admin/StaffManagement';
import ItemStatusManager from '@/components/order/ItemStatusManager';
import BillGeneration from '@/components/cafe/BillGeneration';
import MarketingDashboard from '@/components/marketing/MarketingDashboard';

interface Cafe {
  id: string;
  name: string;
  address: string;
  logo?: string;
  razorpay_key?: string;
  multi_chef_mode?: boolean;
}

interface StaffMember {
  id: string;
  email: string;
}

interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  status?: string;
}

interface Order {
  id: string;
  items: OrderItem[];
  total_amount: number;
  status: 'received' | 'preparing' | 'ready' | 'served';
  payment_status: 'pending' | 'completed' | 'failed' | 'refunded';
  customer_name?: string;
  customer_phone?: string;
  created_at: string;
  special_instructions?: string;
}

export default function CafeOwnerDashboard() {
  const { profile, signOut } = useAuth();
  const [searchParams] = useSearchParams();
  const [cafe, setCafe] = useState<Cafe | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Get the tab from URL params or default to 'orders'
  const defaultTab = searchParams.get('tab') || 'orders';

  const fetchCafeData = useCallback(async () => {
    if (!profile?.cafe_id) {
      setLoading(false);
      return;
    }

    try {
      // Fetch cafe details
      const { data: cafeData, error: cafeError } = await supabase
        .from('cafes')
        .select('*')
        .eq('id', profile.cafe_id)
        .single();

      if (cafeError) throw cafeError;
      setCafe(cafeData);

      // Fetch recent orders
      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select('*')
        .eq('cafe_id', profile.cafe_id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (ordersError) throw ordersError;
      setOrders(ordersData as unknown as Order[] || []);

      // Fetch staff if multi-chef mode is enabled
      if (cafeData?.multi_chef_mode) {
        const { data: staffData } = await supabase
          .from('profiles')
          .select('id, email')
          .eq('cafe_id', profile.cafe_id)
          .eq('role', 'staff');
        
        setStaff(staffData || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch cafe data',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  }, [profile?.cafe_id]);

  const updateOrderStatus = async (orderId: string, newStatus: 'received' | 'preparing' | 'ready' | 'served') => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('id', orderId);

      if (error) throw error;

      setOrders(orders.map(order => 
        order.id === orderId 
          ? { ...order, status: newStatus }
          : order
      ));

      toast({
        title: 'Success',
        description: `Order status updated to ${newStatus}`
      });
    } catch (error) {
      console.error('Error updating order status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update order status',
        variant: 'destructive'
      });
    }
  };

  const updatePaymentStatus = async (orderId: string, newPaymentStatus: 'pending' | 'completed' | 'failed' | 'refunded') => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ payment_status: newPaymentStatus })
        .eq('id', orderId);

      if (error) throw error;

      setOrders(orders.map(order => 
        order.id === orderId 
          ? { ...order, payment_status: newPaymentStatus }
          : order
      ));

      toast({
        title: 'Success',
        description: `Payment status updated to ${newPaymentStatus}`
      });
    } catch (error) {
      console.error('Error updating payment status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update payment status',
        variant: 'destructive'
      });
    }
  };

  const assignOrderToChef = async (orderId: string, chefId: string | null) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ assigned_chef_id: chefId })
        .eq('id', orderId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: chefId ? 'Order assigned to chef' : 'Order unassigned'
      });

      fetchCafeData();
    } catch (error) {
      console.error('Error assigning order:', error);
      toast({
        title: 'Error',
        description: 'Failed to assign order',
        variant: 'destructive'
      });
    }
  };

  useEffect(() => {
    fetchCafeData();
  }, [fetchCafeData]);

  useEffect(() => {
    // Set up real-time subscription for orders
    if (!profile?.cafe_id) return;

    console.log('Setting up realtime subscription for cafe:', profile.cafe_id);

    const channel = supabase
      .channel(`orders-${profile.cafe_id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
          filter: `cafe_id=eq.${profile.cafe_id}`
        },
        (payload) => {
          console.log('New order received:', payload);
          setOrders(prev => [payload.new as Order, ...prev.slice(0, 9)]);
          
          // Enhanced notification with sound
          toast({
            title: '🔔 New Order Received!',
            description: `Order from ${(payload.new as Order).customer_name || 'Customer'} - ₹${(payload.new as Order).total_amount}`,
            duration: 5000
          });

          // Play notification sound if available
          if ('Audio' in window) {
            try {
              // Simple notification beep
              const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTt+xO/Jd');
              audio.play().catch(() => {}); // Ignore errors
            } catch (e) {
              // Fallback notification
              if (navigator.vibrate) {
                navigator.vibrate([200, 100, 200]);
              }
            }
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `cafe_id=eq.${profile.cafe_id}`
        },
        (payload) => {
          console.log('Order updated:', payload);
          setOrders(prev => prev.map(order => 
            order.id === payload.new.id ? payload.new as Order : order
          ));
        }
      )
      .subscribe((status) => {
        console.log('Subscription status:', status);
      });

    return () => {
      console.log('Removing realtime subscription');
      supabase.removeChannel(channel);
    };
  }, [profile?.cafe_id]);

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

  if (!profile?.cafe_id || !cafe) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold">Cafe Owner Dashboard</h1>
            <Button onClick={signOut} variant="outline">Sign Out</Button>
          </div>
          <CreateCafeForm onCafeCreated={() => {
            // Refresh the page to reload with new cafe data
            window.location.reload();
          }} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">{cafe.name}</h1>
            <p className="text-muted-foreground">Cafe Owner Dashboard</p>
          </div>
          <Button onClick={signOut} variant="outline" className="self-start sm:self-auto">
            Sign Out
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {orders.filter(order => 
                  new Date(order.created_at).toDateString() === new Date().toDateString()
                ).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ₹{orders
                  .filter(order => 
                    new Date(order.created_at).toDateString() === new Date().toDateString() &&
                    order.payment_status === 'completed'
                  )
                  .reduce((sum, order) => sum + order.total_amount, 0)
                  .toFixed(2)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {orders.filter(order => ['received', 'preparing'].includes(order.status)).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{orders.length}</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue={defaultTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-3 sm:grid-cols-10 h-auto">
            <TabsTrigger value="orders" className="text-xs sm:text-sm py-2">Orders</TabsTrigger>
            <TabsTrigger value="bills" className="text-xs sm:text-sm py-2">Bills</TabsTrigger>
            <TabsTrigger value="menu" className="text-xs sm:text-sm py-2">Menu</TabsTrigger>
            <TabsTrigger value="menu-settings" className="text-xs sm:text-sm py-2">Menu Settings</TabsTrigger>
            <TabsTrigger value="tables" className="text-xs sm:text-sm py-2">Tables</TabsTrigger>
            <TabsTrigger value="staff" className="text-xs sm:text-sm py-2">Staff</TabsTrigger>
            <TabsTrigger value="reports" className="text-xs sm:text-sm py-2">Reports</TabsTrigger>
            <TabsTrigger value="advertisements" className="text-xs sm:text-sm py-2">Ads</TabsTrigger>
            <TabsTrigger value="marketing" className="text-xs sm:text-sm py-2">Marketing</TabsTrigger>
            <TabsTrigger value="settings" className="text-xs sm:text-sm py-2">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="bills" className="space-y-4">
            <BillGeneration cafeId={cafe.id} />
          </TabsContent>

          <TabsContent value="orders" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Recent Orders</CardTitle>
                <CardDescription>
                  Manage incoming orders and update their status
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div key={order.id} className="border rounded-lg p-4">
                      <div className="flex flex-col sm:flex-row sm:justify-between gap-3 mb-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">
                            {order.customer_name || 'Customer'} 
                            {order.customer_phone && ` - ${order.customer_phone}`}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(order.created_at).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-left sm:text-right flex-shrink-0">
                          <p className="font-bold text-lg">₹{order.total_amount}</p>
                          <div className="flex sm:justify-end items-center gap-2 mt-1">
                            {order.payment_status === 'completed' && (
                              <div className="bg-green-500 rounded-full p-1">
                                <CheckCircle className="h-3 w-3 text-white" />
                              </div>
                            )}
                            <Badge variant={order.payment_status === 'completed' ? 'default' : 'secondary'} className="text-xs">
                              {order.payment_status}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col gap-3">
                        {/* Order Items Section with Status Management */}
                        <div className="mb-3 p-3 bg-muted/30 rounded-lg">
                          <p className="text-sm font-semibold mb-3 text-primary">Order Items:</p>
                          {Array.isArray(order.items) && order.items.length > 0 ? (
                            <ItemStatusManager 
                              orderId={order.id} 
                              items={order.items}
                              onUpdate={fetchCafeData}
                            />
                          ) : (
                            <div className="text-sm text-muted-foreground bg-white/50 p-2 rounded border text-center">
                              No items found
                            </div>
                          )}
                        </div>

                        {/* Special Instructions */}
                        {order.special_instructions && (
                          <div className="mb-3 p-3 bg-amber-50 rounded-lg border border-amber-200">
                            <p className="text-sm font-semibold mb-1 text-amber-800">Special Instructions:</p>
                            <p className="text-sm text-amber-700">{order.special_instructions}</p>
                          </div>
                        )}
                        
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline" className="text-xs">{order.status}</Badge>
                          {order.payment_status === 'pending' && (
                            <Badge variant="secondary" className="text-yellow-600 border-yellow-600 text-xs">
                              Payment Pending
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <div className="flex flex-wrap gap-2">
                            {order.status === 'received' && (
                              <Button 
                                size="sm" 
                                onClick={() => updateOrderStatus(order.id, 'preparing')}
                                className="flex-1 sm:flex-none text-xs"
                              >
                                Start Preparing
                              </Button>
                            )}
                            {order.status === 'preparing' && (
                              <Button 
                                size="sm" 
                                onClick={() => updateOrderStatus(order.id, 'ready')}
                                className="flex-1 sm:flex-none text-xs"
                              >
                                Mark Ready
                              </Button>
                            )}
                            {order.status === 'ready' && (
                              <Button 
                                size="sm" 
                                onClick={() => updateOrderStatus(order.id, 'served')}
                                className="flex-1 sm:flex-none text-xs"
                              >
                                Mark Served
                              </Button>
                            )}
                          </div>
                          <SelectUI 
                            value={order.payment_status} 
                            onValueChange={(value) => updatePaymentStatus(order.id, value as any)}
                          >
                            <SelectTrigger className="w-full sm:w-[140px] h-9 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                              <SelectItem value="failed">Failed</SelectItem>
                              <SelectItem value="refunded">Refunded</SelectItem>
                            </SelectContent>
                          </SelectUI>
                          {cafe?.multi_chef_mode && staff.length > 0 && (
                            <SelectUI 
                              value={(order as any).assigned_chef_id || 'unassigned'} 
                              onValueChange={(value) => assignOrderToChef(order.id, value === 'unassigned' ? null : value)}
                            >
                              <SelectTrigger className="w-full sm:w-[150px] h-9 text-xs">
                                <SelectValue placeholder="Assign Chef" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="unassigned">Unassigned</SelectItem>
                                {staff.map((chef) => (
                                  <SelectItem key={chef.id} value={chef.id}>
                                    {chef.email}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </SelectUI>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  {orders.length === 0 && (
                    <p className="text-center py-8 text-muted-foreground">
                      No orders yet
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="menu">
            <MenuManagement />
          </TabsContent>

          <TabsContent value="menu-settings">
            <MenuSettings />
          </TabsContent>

          <TabsContent value="tables">
            <TableManagement />
          </TabsContent>
          
          <TabsContent value="staff">
            <StaffManagement />
          </TabsContent>
          
          <TabsContent value="advertisements">
            <div className="space-y-6">
              <AdvertisementRequests />
              <SpecificAdMessages />
            </div>
          </TabsContent>
          
          <TabsContent value="reports">
            <OrderReports />
          </TabsContent>
          
          <TabsContent value="marketing">
            <MarketingDashboard cafeId={cafe.id} />
          </TabsContent>
          
          <TabsContent value="settings">
            <CafeSettings />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}