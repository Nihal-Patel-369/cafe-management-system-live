import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { Download, Clock, CheckCircle, Utensils, Eye } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import jsPDF from 'jspdf';

interface Order {
  id: string;
  items: any;
  total_amount: number;
  status: 'received' | 'preparing' | 'ready' | 'served';
  payment_status: 'pending' | 'completed' | 'failed' | 'refunded';
  customer_name?: string;
  customer_phone?: string;
  created_at: string;
  cafe_id: string;
  table_id?: string;
  customer_id?: string;
  cafes?: {
    name: string;
    address?: string;
  };
  tables?: {
    label: string;
  };
}

export default function CustomerOrders() {
  const { user, profile, signOut } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          cafes (name, address),
          tables (label)
        `)
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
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

  const generatePDF = (order: Order) => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text('Order Receipt', 20, 20);
    
    // Order details
    doc.setFontSize(12);
    doc.text(`Order ID: ${order.id.slice(-8)}`, 20, 40);
    doc.text(`Date: ${new Date(order.created_at).toLocaleDateString()}`, 20, 50);
    doc.text(`Time: ${new Date(order.created_at).toLocaleTimeString()}`, 20, 60);
    
    // Cafe details
    if (order.cafes) {
      doc.text(`Cafe: ${order.cafes.name}`, 20, 80);
      if (order.cafes.address) {
        doc.text(`Address: ${order.cafes.address}`, 20, 90);
      }
    }
    
    if (order.tables) {
      doc.text(`Table: ${order.tables.label}`, 20, 100);
    }
    
    // Customer details
    doc.text(`Customer: ${order.customer_name || 'Customer'}`, 20, 120);
    
    // Items
    doc.text('Items:', 20, 140);
    let yPos = 150;
    
    const itemsArray = Array.isArray(order.items) ? order.items : [];
    itemsArray.forEach(item => {
      doc.text(`${item.name} x${item.quantity}`, 30, yPos);
      doc.text(`₹${(item.price * item.quantity).toFixed(2)}`, 150, yPos);
      yPos += 10;
    });
    
    // Total
    doc.setFontSize(14);
    doc.text(`Total: ₹${order.total_amount}`, 20, yPos + 20);
    
    // Status
    doc.text(`Status: ${order.status.toUpperCase()}`, 20, yPos + 40);
    doc.text(`Payment: ${order.payment_status.toUpperCase()}`, 20, yPos + 50);
    
    // Save PDF
    doc.save(`order-${order.id.slice(-8)}.pdf`);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'received': return 'bg-blue-100 text-blue-800';
      case 'preparing': return 'bg-yellow-100 text-yellow-800';
      case 'ready': return 'bg-green-100 text-green-800';
      case 'served': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'received': return <Clock className="h-4 w-4" />;
      case 'preparing': return <Utensils className="h-4 w-4" />;
      case 'ready': return <CheckCircle className="h-4 w-4" />;
      case 'served': return <CheckCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  useEffect(() => {
    fetchOrders();

    // Set up real-time subscription for order updates
    if (user) {
      const channel = supabase
        .channel('customer-orders-changes')
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'orders',
            filter: `customer_id=eq.${user.id}`
          },
          (payload) => {
            setOrders(prev => prev.map(order => 
              order.id === payload.new.id ? { ...order, ...payload.new } : order
            ));
            
            toast({
              title: 'Order Updated!',
              description: `Your order status changed to ${(payload.new as any).status}`
            });
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">My Orders</h1>
            <p className="text-muted-foreground">Track your order history</p>
          </div>
          <Button onClick={signOut} variant="outline">
            Sign Out
          </Button>
        </div>

        {orders.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <p className="text-muted-foreground">No orders found</p>
              <p className="text-sm text-muted-foreground mt-2">
                Your order history will appear here
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Card key={order.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {getStatusIcon(order.status)}
                        Order #{order.id.slice(-8)}
                      </CardTitle>
                      <CardDescription>
                        {new Date(order.created_at).toLocaleDateString()} at{' '}
                        {new Date(order.created_at).toLocaleTimeString()}
                      </CardDescription>
                      {order.cafes && (
                        <p className="text-sm font-medium mt-1">
                          {order.cafes.name}
                          {order.tables && ` - ${order.tables.label}`}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <Badge className={getStatusColor(order.status)}>
                        {order.status.toUpperCase()}
                      </Badge>
                      <p className="text-lg font-bold mt-1">₹{order.total_amount}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between items-center">
                    <div className="space-y-1">
                      <p className="text-sm font-medium">
                        {Array.isArray(order.items) ? order.items.length : 0} item{Array.isArray(order.items) && order.items.length > 1 ? 's' : ''}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Payment: {order.payment_status}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Order Details</DialogTitle>
                            <DialogDescription>
                              Order #{order.id.slice(-8)}
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <h4 className="font-semibold mb-2">Items:</h4>
                              <div className="space-y-2">
                                {(Array.isArray(order.items) ? order.items : []).map((item, index) => (
                                  <div key={index} className="flex justify-between text-sm">
                                    <span>{item.name} x{item.quantity}</span>
                                    <span>₹{(item.price * item.quantity).toFixed(2)}</span>
                                  </div>
                                ))}
                                <div className="border-t pt-2 flex justify-between font-semibold">
                                  <span>Total</span>
                                  <span>₹{order.total_amount}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => generatePDF(order)}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download PDF
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}