import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { ArrowLeft, Clock, CheckCircle, XCircle, ChefHat, Package, Truck } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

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

const orderSteps = [
  { status: 'received', label: 'Order Received', icon: CheckCircle, color: 'text-blue-500' },
  { status: 'preparing', label: 'Preparing', icon: ChefHat, color: 'text-yellow-500' },
  { status: 'ready', label: 'Ready', icon: Package, color: 'text-green-500' },
  { status: 'delivered', label: 'Delivered', icon: Truck, color: 'text-gray-500' },
];

const getStatusProgress = (status: string): number => {
  const statusIndex = orderSteps.findIndex(step => step.status === status);
  return ((statusIndex + 1) / orderSteps.length) * 100;
};

const itemStatusConfig = {
  pending: { label: 'Pending', color: 'bg-gray-100 text-gray-700 border-gray-300' },
  preparing: { label: 'Preparing', color: 'bg-yellow-100 text-yellow-700 border-yellow-300' },
  ready: { label: 'Ready', color: 'bg-green-100 text-green-700 border-green-300' },
  served: { label: 'Served', color: 'bg-blue-100 text-blue-700 border-blue-300' },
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
            <CardTitle>Your Orders</CardTitle>
            <CardDescription>
              Track your orders in real-time
            </CardDescription>
          </CardHeader>
          <CardContent>
            {orders.length === 0 ? (
              <div className="text-center py-12">
                <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No orders yet</p>
                <p className="text-sm text-muted-foreground mt-2">Your order history will appear here</p>
              </div>
            ) : (
              <div className="space-y-6">
                {orders.map((order) => (
                  <Card key={order.id} className="overflow-hidden border-2">
                    <CardHeader className="bg-muted/30 pb-4">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <CardTitle className="text-xl mb-1">
                            {order.cafes.name}
                          </CardTitle>
                          <CardDescription className="text-xs">
                            {order.tables && `Table: ${order.tables.label} • `}
                            Order #{order.id.slice(-8).toUpperCase()}
                          </CardDescription>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(order.created_at).toLocaleString()}
                          </p>
                        </div>
                        <Badge 
                          variant={order.payment_status === 'completed' ? 'default' : 'secondary'}
                          className="text-xs"
                        >
                          {order.payment_status === 'completed' ? (
                            <><CheckCircle className="h-3 w-3 mr-1" />Paid</>
                          ) : (
                            <><Clock className="h-3 w-3 mr-1" />Pending</>
                          )}
                        </Badge>
                      </div>

                      {/* Order Status Progress */}
                      {order.status !== 'cancelled' && (
                        <div className="space-y-3">
                          <Progress value={getStatusProgress(order.status)} className="h-2" />
                          <div className="flex justify-between items-center">
                            {orderSteps.map((step, idx) => {
                              const Icon = step.icon;
                              const isActive = orderSteps.findIndex(s => s.status === order.status) >= idx;
                              const isCurrent = step.status === order.status;
                              
                              return (
                                <div key={step.status} className="flex flex-col items-center gap-1">
                                  <div className={`rounded-full p-2 ${isActive ? 'bg-primary' : 'bg-muted'}`}>
                                    <Icon className={`h-4 w-4 ${isActive ? 'text-primary-foreground' : 'text-muted-foreground'}`} />
                                  </div>
                                  <span className={`text-xs font-medium ${isCurrent ? 'text-primary' : 'text-muted-foreground'}`}>
                                    {step.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {order.status === 'cancelled' && (
                        <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg">
                          <XCircle className="h-5 w-5" />
                          <span className="font-medium">Order Cancelled</span>
                        </div>
                      )}
                    </CardHeader>

                    <CardContent className="pt-6">
                      <h4 className="font-semibold mb-3 text-sm uppercase text-muted-foreground">Order Items</h4>
                      <div className="space-y-2">
                        {order.items.map((item, idx) => {
                          const itemStatus = getItemStatus(item);
                          const statusConfig = itemStatusConfig[itemStatus as keyof typeof itemStatusConfig] || itemStatusConfig.pending;
                          
                          return (
                            <div key={idx} className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors">
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">{item.name}</span>
                                  <Badge 
                                    variant="outline" 
                                    className={`text-xs border ${statusConfig.color}`}
                                  >
                                    {statusConfig.label}
                                  </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">Quantity: {item.quantity}</p>
                              </div>
                              <div className="text-right">
                                <p className="font-semibold">₹{(item.price * item.quantity).toFixed(2)}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {order.special_instructions && (
                        <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                          <p className="text-xs font-medium text-yellow-800 mb-1">Special Instructions:</p>
                          <p className="text-sm text-yellow-700">{order.special_instructions}</p>
                        </div>
                      )}

                      <div className="flex justify-between items-center pt-4 mt-4 border-t">
                        <span className="text-lg font-semibold">Total Amount</span>
                        <span className="text-2xl font-bold text-primary">₹{order.total_amount.toFixed(2)}</span>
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
