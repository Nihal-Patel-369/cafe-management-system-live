import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { ArrowLeft, Clock, CheckCircle, XCircle } from 'lucide-react';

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
  status: string;
  payment_status: string;
  created_at: string;
  special_instructions?: string;
  cafes: {
    name: string;
  };
  tables?: {
    label: string;
  };
}

const statusColors = {
  received: 'bg-blue-500',
  preparing: 'bg-yellow-500',
  ready: 'bg-green-500',
  delivered: 'bg-gray-500',
  cancelled: 'bg-red-500',
};

const itemStatusColors = {
  pending: 'bg-gray-400',
  preparing: 'bg-yellow-500',
  ready: 'bg-green-500',
  served: 'bg-blue-500',
};

export default function CustomerOrderHistory() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/customer-auth');
      return;
    }
    
    if (profile?.role !== 'customer') {
      toast({
        title: 'Access Denied',
        description: 'This page is only for customers',
        variant: 'destructive'
      });
      navigate('/');
      return;
    }

    fetchOrders();

    // Set up real-time subscription
    const channel = supabase
      .channel('customer-orders')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `customer_id=eq.${user.id}`
        },
        () => {
          fetchOrders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, profile, navigate]);

  const fetchOrders = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          items,
          total_amount,
          status,
          payment_status,
          created_at,
          special_instructions,
          cafes!inner(name),
          tables(label)
        `)
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data as unknown as Order[] || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast({
        title: 'Error',
        description: 'Failed to load order history',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const getItemStatus = (item: OrderItem): string => {
    return item.status || 'pending';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Your Order History</CardTitle>
            <CardDescription>
              View and track all your orders
            </CardDescription>
          </CardHeader>
          <CardContent>
            {orders.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>No orders yet</p>
                <p className="text-sm mt-2">Your order history will appear here</p>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <Card key={order.id} className="overflow-hidden">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-lg">
                            {order.cafes.name}
                            {order.tables && ` - ${order.tables.label}`}
                          </CardTitle>
                          <CardDescription>
                            Order ID: {order.id.slice(-8).toUpperCase()}
                          </CardDescription>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(order.created_at).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex flex-col gap-2 items-end">
                          <Badge className={statusColors[order.status as keyof typeof statusColors] || 'bg-gray-500'}>
                            {order.status}
                          </Badge>
                          <Badge variant="outline">
                            {order.payment_status === 'completed' ? (
                              <CheckCircle className="h-3 w-3 mr-1 text-green-600" />
                            ) : (
                              <Clock className="h-3 w-3 mr-1 text-yellow-600" />
                            )}
                            {order.payment_status}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm">Items:</h4>
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between text-sm py-2 border-b last:border-0">
                            <div className="flex-1">
                              <span className="font-medium">{item.name}</span>
                              <span className="text-muted-foreground"> x {item.quantity}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <Badge 
                                variant="outline" 
                                className={`${itemStatusColors[getItemStatus(item) as keyof typeof itemStatusColors] || 'bg-gray-400'} text-white text-xs`}
                              >
                                {getItemStatus(item)}
                              </Badge>
                              <span className="font-medium">₹{(item.price * item.quantity).toFixed(2)}</span>
                            </div>
                          </div>
                        ))}
                        {order.special_instructions && (
                          <div className="mt-3 p-2 bg-muted rounded text-xs">
                            <span className="font-medium">Note: </span>
                            {order.special_instructions}
                          </div>
                        )}
                        <div className="flex justify-between items-center pt-3 font-bold">
                          <span>Total:</span>
                          <span className="text-lg">₹{order.total_amount.toFixed(2)}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
