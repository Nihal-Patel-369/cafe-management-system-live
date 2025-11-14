import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from '@/hooks/use-toast';
import { Loader2, FileText } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

interface Order {
  id: string;
  items: OrderItem[];
  total_amount: number;
  status: string;
  payment_status: string;
  customer_name?: string;
  customer_phone?: string;
  customer_id?: string;
  created_at: string;
}

interface Customer {
  id: string;
  name: string;
  phone?: string;
}

interface BillGenerationProps {
  cafeId: string;
}

export default function BillGeneration({ cafeId }: BillGenerationProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchCustomers();
  }, [cafeId]);

  useEffect(() => {
    if (selectedCustomerId) {
      fetchCustomerOrders();
    } else {
      setOrders([]);
      setSelectedOrders([]);
    }
  }, [selectedCustomerId]);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      // Fetch all orders for this cafe that have customer info
      const { data: ordersData, error } = await supabase
        .from('orders')
        .select('customer_id, customer_name, customer_phone')
        .eq('cafe_id', cafeId)
        .not('customer_id', 'is', null)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Group by customer and create unique customer list
      const customerMap = new Map<string, Customer>();
      ordersData?.forEach(order => {
        if (order.customer_id && !customerMap.has(order.customer_id)) {
          customerMap.set(order.customer_id, {
            id: order.customer_id,
            name: order.customer_name || 'Unknown Customer',
            phone: order.customer_phone,
          });
        }
      });

      setCustomers(Array.from(customerMap.values()));
    } catch (error) {
      console.error('Error fetching customers:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch customers',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomerOrders = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('cafe_id', cafeId)
        .eq('customer_id', selectedCustomerId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders((data as unknown as Order[]) || []);
      setSelectedOrders([]);
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch customer orders',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleOrderSelection = (orderId: string) => {
    setSelectedOrders(prev => {
      if (prev.includes(orderId)) {
        return prev.filter(id => id !== orderId);
      } else {
        return [...prev, orderId];
      }
    });
  };

  const generateBill = async () => {
    if (selectedOrders.length === 0) {
      toast({
        title: 'No Orders Selected',
        description: 'Please select at least one order to generate a bill',
        variant: 'destructive'
      });
      return;
    }

    setGenerating(true);
    try {
      const selectedOrdersData = orders.filter(order => selectedOrders.includes(order.id));
      const totalAmount = selectedOrdersData.reduce((sum, order) => sum + order.total_amount, 0);
      const customer = customers.find(c => c.id === selectedCustomerId);

      // Generate bill content
      const billContent = `
═══════════════════════════════════
           CUSTOMER BILL
═══════════════════════════════════

Customer: ${customer?.name}
${customer?.phone ? `Phone: ${customer.phone}` : ''}
Date: ${new Date().toLocaleString()}

───────────────────────────────────
ORDERS
───────────────────────────────────
${selectedOrdersData.map((order, idx) => `
Order #${idx + 1} (${new Date(order.created_at).toLocaleString()})
${order.items.map((item: OrderItem) => 
  `  ${item.quantity}x ${item.name} - ₹${(item.price * item.quantity).toFixed(2)}`
).join('\n')}
Subtotal: ₹${order.total_amount.toFixed(2)}
`).join('\n')}
───────────────────────────────────
TOTAL AMOUNT: ₹${totalAmount.toFixed(2)}
═══════════════════════════════════

Thank you for your business!
      `.trim();

      // Create a downloadable bill
      const blob = new Blob([billContent], { type: 'text/plain' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bill-${customer?.name.replace(/\s+/g, '-')}-${Date.now()}.txt`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: 'Success',
        description: 'Bill generated and downloaded successfully',
      });

      // Clear selection
      setSelectedOrders([]);
    } catch (error) {
      console.error('Error generating bill:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate bill',
        variant: 'destructive'
      });
    } finally {
      setGenerating(false);
    }
  };

  const selectedOrdersData = orders.filter(order => selectedOrders.includes(order.id));
  const totalAmount = selectedOrdersData.reduce((sum, order) => sum + order.total_amount, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Generate Customer Bill</CardTitle>
        <CardDescription>
          Select a customer and their orders to generate a consolidated bill
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Select Customer</label>
          <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
            <SelectTrigger>
              <SelectValue placeholder="Choose a customer" />
            </SelectTrigger>
            <SelectContent>
              {customers.map(customer => (
                <SelectItem key={customer.id} value={customer.id}>
                  {customer.name} {customer.phone ? `(${customer.phone})` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {loading && (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {selectedCustomerId && !loading && orders.length === 0 && (
          <p className="text-center py-8 text-muted-foreground">
            No orders found for this customer
          </p>
        )}

        {selectedCustomerId && !loading && orders.length > 0 && (
          <>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {orders.map(order => (
                <div
                  key={order.id}
                  className="border rounded-lg p-4 space-y-2 hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id={order.id}
                      checked={selectedOrders.includes(order.id)}
                      onCheckedChange={() => toggleOrderSelection(order.id)}
                    />
                    <div className="flex-1 space-y-1">
                      <label
                        htmlFor={order.id}
                        className="text-sm font-medium cursor-pointer"
                      >
                        Order from {new Date(order.created_at).toLocaleString()}
                      </label>
                      <div className="text-sm text-muted-foreground space-y-1">
                        {order.items.map((item: OrderItem) => (
                          <div key={item.id}>
                            {item.quantity}x {item.name} - ₹{(item.price * item.quantity).toFixed(2)}
                          </div>
                        ))}
                      </div>
                      <p className="text-sm font-semibold">
                        Total: ₹{order.total_amount.toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {selectedOrders.length > 0 && (
              <div className="border-t pt-4 space-y-4">
                <div className="flex justify-between items-center text-lg font-bold">
                  <span>Total Bill Amount:</span>
                  <span>₹{totalAmount.toFixed(2)}</span>
                </div>
                <Button
                  onClick={generateBill}
                  disabled={generating}
                  className="w-full"
                  size="lg"
                >
                  {generating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <FileText className="mr-2 h-4 w-4" />
                      Generate & Download Bill ({selectedOrders.length} {selectedOrders.length === 1 ? 'order' : 'orders'})
                    </>
                  )}
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
