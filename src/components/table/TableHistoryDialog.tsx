import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { History } from 'lucide-react';
import { format } from 'date-fns';

interface Order {
  id: string;
  items: any;
  total_amount: number;
  status: string;
  payment_status: string;
  customer_name?: string;
  customer_phone?: string;
  created_at: string;
}

interface TableHistoryDialogProps {
  tableId: string;
  tableLabel: string;
}

export default function TableHistoryDialog({ tableId, tableLabel }: TableHistoryDialogProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const fetchTableOrders = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('table_id', tableId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
      console.error('Error fetching table orders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchTableOrders();
    }
  }, [open]);

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      received: 'secondary',
      preparing: 'default',
      ready: 'outline',
      delivered: 'default',
      cancelled: 'destructive'
    };
    return <Badge variant={variants[status] || 'default'}>{status}</Badge>;
  };

  const getPaymentBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive'> = {
      pending: 'secondary',
      completed: 'default',
      failed: 'destructive'
    };
    return <Badge variant={variants[status] || 'default'}>{status}</Badge>;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="text-xs">
          <History className="h-3 w-3 mr-1" />
          <span className="hidden sm:inline">History</span>
          <span className="sm:hidden">Hist</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>{tableLabel} - Order History</DialogTitle>
          <DialogDescription>
            View all previous orders for this table
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="h-[500px] pr-4">
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No orders found for this table</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <Card key={order.id}>
                  <CardContent className="pt-6">
                    <div className="space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium">Order #{order.id.slice(0, 8)}</p>
                          <p className="text-sm text-muted-foreground">
                            {format(new Date(order.created_at), 'PPp')}
                          </p>
                        </div>
                        <div className="text-right space-y-1">
                          {getStatusBadge(order.status)}
                          {getPaymentBadge(order.payment_status)}
                        </div>
                      </div>

                      {order.customer_name && (
                        <div className="text-sm">
                          <span className="text-muted-foreground">Customer: </span>
                          <span className="font-medium">{order.customer_name}</span>
                          {order.customer_phone && (
                            <span className="text-muted-foreground ml-2">
                              ({order.customer_phone})
                            </span>
                          )}
                        </div>
                      )}

                      <div className="border-t pt-2">
                        <p className="text-sm font-medium mb-2">Items:</p>
                        <div className="space-y-1">
                          {Array.isArray(order.items) && order.items.map((item: any, idx: number) => (
                            <div key={idx} className="text-sm flex justify-between">
                              <span>
                                {item.quantity}x {item.name}
                              </span>
                              <span className="font-medium">
                                ₹{(item.price * item.quantity).toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="border-t pt-2 flex justify-between items-center">
                        <span className="font-semibold">Total:</span>
                        <span className="text-lg font-bold">
                          ₹{Number(order.total_amount).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
