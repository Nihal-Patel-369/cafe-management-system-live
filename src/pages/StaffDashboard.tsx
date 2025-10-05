import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  status?: 'pending' | 'preparing' | 'ready' | 'served';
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
  tables?: { label: string };
  assigned_chef_id?: string | null;
}

interface Cafe {
  multi_chef_mode: boolean;
}

export default function StaffDashboard() {
  const { profile, signOut } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [cafe, setCafe] = useState<Cafe | null>(null);
  const [loading, setLoading] = useState(true);
  const [myProfileId, setMyProfileId] = useState<string | null>(null);

  const fetchOrders = async () => {
    if (!profile?.cafe_id) return;

    try {
      // Fetch cafe settings to check multi-chef mode
      const { data: cafeData } = await supabase
        .from('cafes')
        .select('multi_chef_mode')
        .eq('id', profile.cafe_id)
        .single();

      setCafe(cafeData);

      // Fetch my profile ID
      const { data: myProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_id', profile.user_id)
        .single();

      setMyProfileId(myProfile?.id || null);

      const { data, error } = await supabase
        .from('orders')
        .select('*, tables(label)')
        .eq('cafe_id', profile.cafe_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders((data as unknown as Order[]) || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch orders',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const speakOrderNotification = (order: Order) => {
    const tableLabel = order.tables?.label || 'Unknown';
    const message = `New order received from table number ${tableLabel}`;
    
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.lang = 'en-US';
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const updateItemStatus = async (orderId: string, itemId: string, newStatus: 'pending' | 'preparing' | 'ready' | 'served') => {
    try {
      const order = orders.find(o => o.id === orderId);
      if (!order) return;

      const updatedItems = order.items.map(item => 
        item.id === itemId ? { ...item, status: newStatus } : item
      );

      const { error } = await supabase
        .from('orders')
        .update({ items: updatedItems as any })
        .eq('id', orderId);

      if (error) throw error;

      setOrders(orders.map(o => 
        o.id === orderId 
          ? { ...o, items: updatedItems }
          : o
      ));

      toast({
        title: 'Success',
        description: `Item marked as ${newStatus}`
      });
    } catch (error) {
      console.error('Error updating item status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update item status',
        variant: 'destructive'
      });
    }
  };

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

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    // Set up real-time subscription for orders
    if (!profile?.cafe_id) return;

    console.log('Staff: Setting up realtime subscription for cafe:', profile.cafe_id);

    const channel = supabase
      .channel(`staff-orders-${profile.cafe_id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `cafe_id=eq.${profile.cafe_id}`
        },
        async (payload) => {
          console.log('Staff: Order update received:', payload);
          if (payload.eventType === 'INSERT') {
            const newOrder = payload.new as any;
            
            // Fetch table info for the new order
            const { data: orderWithTable } = await supabase
              .from('orders')
              .select('*, tables(label)')
              .eq('id', newOrder.id)
              .single();

            const orderToAdd = (orderWithTable || newOrder) as Order;
            setOrders(prev => [orderToAdd, ...prev]);
            
            toast({
              title: '🔔 New Order!',
              description: `Order from ${orderToAdd.customer_name || 'Customer'}`
            });

            // Speak the notification
            speakOrderNotification(orderToAdd);
          } else if (payload.eventType === 'UPDATE') {
            setOrders(prev => prev.map(order => 
              order.id === payload.new.id ? payload.new as Order : order
            ));
          }
        }
      )
      .subscribe((status) => {
        console.log('Staff: Subscription status:', status);
      });

    return () => {
      console.log('Staff: Removing realtime subscription');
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

  // Filter orders based on multi-chef mode
  const filteredOrders = cafe?.multi_chef_mode
    ? orders.filter(order => 
        !order.assigned_chef_id || order.assigned_chef_id === myProfileId
      )
    : orders;

  const pendingOrders = filteredOrders.filter(order => ['received', 'preparing'].includes(order.status));
  const readyOrders = filteredOrders.filter(order => order.status === 'ready');
  const completedOrders = filteredOrders.filter(order => order.status === 'served');

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Staff Dashboard</h1>
            <p className="text-muted-foreground">Manage incoming orders</p>
          </div>
          <Button onClick={signOut} variant="outline" className="self-start sm:self-auto">
            Sign Out
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">
                {pendingOrders.length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ready Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {readyOrders.length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed Today</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {completedOrders.filter(order => 
                  new Date(order.created_at).toDateString() === new Date().toDateString()
                ).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{filteredOrders.length}</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Pending Orders */}
          <Card>
            <CardHeader>
              <CardTitle className="text-orange-600">Pending Orders</CardTitle>
              <CardDescription>
                Orders that need to be prepared
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {pendingOrders.map((order) => (
                  <div key={order.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-medium">
                          {order.customer_name || 'Customer'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(order.created_at).toLocaleTimeString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">₹{order.total_amount}</p>
                        <Badge variant="outline">{order.status}</Badge>
                      </div>
                    </div>
                    <div className="mb-3">
                      <p className="text-sm font-medium mb-2">Items:</p>
                      <div className="space-y-2">
                        {Array.isArray(order.items) ? order.items.map((item: OrderItem) => (
                          <div key={item.id} className="border rounded p-2 bg-muted/30">
                            <div className="flex justify-between items-start mb-2">
                              <div className="flex-1">
                                <span className="font-medium">{item.name} x {item.quantity}</span>
                                <div className="text-xs text-muted-foreground mt-1">
                                  <Badge variant={
                                    item.status === 'served' ? 'default' :
                                    item.status === 'ready' ? 'secondary' :
                                    item.status === 'preparing' ? 'outline' : 'outline'
                                  } className="text-xs">
                                    {item.status || 'pending'}
                                  </Badge>
                                </div>
                              </div>
                              <span className="text-sm font-medium">₹{item.price * item.quantity}</span>
                            </div>
                            {(!item.status || item.status === 'pending') && (
                              <Button 
                                size="sm" 
                                variant="outline"
                                className="w-full text-xs h-7"
                                onClick={() => updateItemStatus(order.id, item.id, 'preparing')}
                              >
                                Start Preparing
                              </Button>
                            )}
                            {item.status === 'preparing' && (
                              <Button 
                                size="sm" 
                                variant="outline"
                                className="w-full text-xs h-7"
                                onClick={() => updateItemStatus(order.id, item.id, 'ready')}
                              >
                                Mark Ready
                              </Button>
                            )}
                            {item.status === 'ready' && (
                              <Button 
                                size="sm" 
                                variant="default"
                                className="w-full text-xs h-7"
                                onClick={() => updateItemStatus(order.id, item.id, 'served')}
                              >
                                Mark Served
                              </Button>
                            )}
                          </div>
                        )) : (
                          <div className="text-sm text-muted-foreground">
                            {typeof order.items === 'string' ? order.items : 'No items found'}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Special Instructions */}
                    {order.special_instructions && (
                      <div className="mb-3 p-2 bg-amber-50 rounded border border-amber-200">
                        <p className="text-sm font-semibold mb-1 text-amber-800">Special Instructions:</p>
                        <p className="text-sm text-amber-700">{order.special_instructions}</p>
                      </div>
                    )}
                    <div className="space-y-2">
                      {order.status === 'received' && (
                        <Button 
                          size="sm" 
                          className="w-full"
                          onClick={() => updateOrderStatus(order.id, 'preparing')}
                        >
                          Start Preparing
                        </Button>
                      )}
                      {order.status === 'preparing' && (
                        <Button 
                          size="sm" 
                          className="w-full"
                          onClick={() => updateOrderStatus(order.id, 'ready')}
                        >
                          Mark Ready
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                {pendingOrders.length === 0 && (
                  <p className="text-center py-4 text-muted-foreground">
                    No pending orders
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Ready Orders */}
          <Card>
            <CardHeader>
              <CardTitle className="text-green-600">Ready Orders</CardTitle>
              <CardDescription>
                Orders ready for pickup/serving
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {readyOrders.map((order) => (
                  <div key={order.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-medium">
                          {order.customer_name || 'Customer'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(order.created_at).toLocaleTimeString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">₹{order.total_amount}</p>
                        <Badge variant="default">Ready</Badge>
                      </div>
                    </div>
                    <div className="mb-3">
                      <p className="text-sm font-medium mb-2">Items:</p>
                      <div className="space-y-2">
                        {Array.isArray(order.items) ? order.items.map((item: OrderItem) => (
                          <div key={item.id} className="flex justify-between items-center text-sm">
                            <div className="flex-1">
                              <span>{item.name} x {item.quantity}</span>
                              <Badge variant="default" className="ml-2 text-xs">
                                {item.status || 'ready'}
                              </Badge>
                            </div>
                            <span className="font-medium">₹{item.price * item.quantity}</span>
                          </div>
                        )) : (
                          <div className="text-sm text-muted-foreground">
                            {typeof order.items === 'string' ? order.items : 'No items found'}
                          </div>
                        )}
                      </div>
                    </div>
                    <Button 
                      size="sm" 
                      className="w-full"
                      onClick={() => updateOrderStatus(order.id, 'served')}
                    >
                      Mark Served
                    </Button>
                  </div>
                ))}
                {readyOrders.length === 0 && (
                  <p className="text-center py-4 text-muted-foreground">
                    No ready orders
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Recent Completed */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Completed</CardTitle>
              <CardDescription>
                Recently served orders
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {completedOrders.slice(0, 5).map((order) => (
                  <div key={order.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-medium">
                          {order.customer_name || 'Customer'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(order.created_at).toLocaleTimeString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">₹{order.total_amount}</p>
                        <Badge variant="secondary">Served</Badge>
                      </div>
                    </div>
                    <div className="mb-2">
                      <p className="text-sm font-medium mb-2">Items:</p>
                      <div className="space-y-1">
                        {Array.isArray(order.items) ? order.items.map((item: OrderItem) => (
                          <div key={item.id} className="flex justify-between items-center text-sm text-muted-foreground">
                            <div className="flex-1">
                              <span>{item.name} x {item.quantity}</span>
                              <Badge variant="secondary" className="ml-2 text-xs">
                                {item.status || 'served'}
                              </Badge>
                            </div>
                            <span>₹{item.price * item.quantity}</span>
                          </div>
                        )) : (
                          <div className="text-sm text-muted-foreground">
                            {typeof order.items === 'string' ? order.items : 'No items found'}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {completedOrders.length === 0 && (
                  <p className="text-center py-4 text-muted-foreground">
                    No completed orders
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}