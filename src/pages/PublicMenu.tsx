import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Minus, Plus, ShoppingCart } from 'lucide-react';

interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  available: boolean;
}

interface Cafe {
  id: string;
  name: string;
  address?: string;
  logo?: string;
  require_online_payment: boolean;
  allow_payment_choice: boolean;
}

interface Table {
  id: string;
  label: string;
  is_active: boolean;
}

interface CartItem extends MenuItem {
  quantity: number;
}

export default function PublicMenu() {
  const { cafeId, tableId } = useParams();
  const [cafe, setCafe] = useState<Cafe | null>(null);
  const [table, setTable] = useState<Table | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCheckout, setShowCheckout] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cash'>('cash');
  const [placing, setPlacing] = useState(false);

  const fetchData = async () => {
    if (!cafeId || !tableId) return;

    try {
      // Fetch cafe details
      const { data: cafeData, error: cafeError } = await supabase
        .from('cafes')
        .select('id, name, address, logo, require_online_payment, allow_payment_choice')
        .eq('id', cafeId)
        .single();

      if (cafeError) throw cafeError;
      setCafe(cafeData);

      // Set default payment method based on cafe settings
      if (cafeData.require_online_payment) {
        setPaymentMethod('online');
      }

      // Fetch table details
      const { data: tableData, error: tableError } = await supabase
        .from('tables')
        .select('id, label, is_active')
        .eq('id', tableId)
        .eq('cafe_id', cafeId)
        .single();

      if (tableError) throw tableError;
      setTable(tableData);

      if (!tableData.is_active) {
        toast({
          title: 'Table Unavailable',
          description: 'This table is currently not accepting orders',
          variant: 'destructive'
        });
        return;
      }

      // Fetch menu items
      const { data: menuItemsData, error: menuError } = await supabase
        .from('menu_items')
        .select('*')
        .eq('cafe_id', cafeId)
        .eq('available', true)
        .order('name');

      if (menuError) throw menuError;
      setMenuItems(menuItemsData || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load menu',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(cartItem => cartItem.id === item.id);
      if (existing) {
        return prev.map(cartItem =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      } else {
        return [...prev, { ...item, quantity: 1 }];
      }
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart(prev => {
      const existing = prev.find(cartItem => cartItem.id === itemId);
      if (existing && existing.quantity > 1) {
        return prev.map(cartItem =>
          cartItem.id === itemId
            ? { ...cartItem, quantity: cartItem.quantity - 1 }
            : cartItem
        );
      } else {
        return prev.filter(cartItem => cartItem.id !== itemId);
      }
    });
  };

  const getTotalAmount = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const placeOrder = async () => {
    if (!customerName.trim() || cart.length === 0) {
      toast({
        title: 'Invalid Order',
        description: 'Please add items to cart and provide your name',
        variant: 'destructive'
      });
      return;
    }

    // Check if email is provided for customer account creation
    const customerEmail = customerPhone.includes('@') ? customerPhone : null;

    // If online payment is required, process payment first
    if (cafe?.require_online_payment) {
      setPlacing(true);
      toast({
        title: 'Processing Payment',
        description: 'Redirecting to payment gateway...'
      });
      
      // Simulate payment processing (in real app, this would redirect to Razorpay)
      setTimeout(() => {
        handlePaymentSuccess();
      }, 2000);
      return;
    }

    // If payment choice is available and user chose online payment
    if (cafe?.allow_payment_choice && paymentMethod === 'online') {
      setPlacing(true);
      toast({
        title: 'Processing Payment',
        description: 'Redirecting to payment gateway...'
      });
      
      // Simulate payment processing (in real app, this would redirect to Razorpay)
      setTimeout(() => {
        handlePaymentSuccess();
      }, 2000);
      return;
    }

    // Place order directly for cash payment
    await createOrder('pending');
  };

  const handlePaymentSuccess = async () => {
    // This would be called after successful online payment
    await createOrder('completed');
  };

  const createOrder = async (paymentStatus: 'pending' | 'completed') => {
    setPlacing(true);

    try {
      const orderItems = cart.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity
      }));

      // Check if customer provided email for account creation
      const customerEmail = customerPhone.includes('@') ? customerPhone : null;
      let customerId = null;

        if (customerEmail) {
          try {
            // Create customer account automatically
            const password = Math.random().toString(36).slice(-8);
            const { data: authData, error: signUpError } = await supabase.auth.signUp({
              email: customerEmail.trim().toLowerCase(),
              password,
              options: {
                data: {
                  name: customerName.trim(),
                  role: 'customer'
                }
              }
            });

            if (!signUpError && authData.user) {
              customerId = authData.user.id;
              toast({
                title: 'Account Created!',
                description: 'Check your email to sign in and track orders.',
              });
            }
          } catch (error) {
            console.log('Customer account creation failed, placing order without account');
          }
        }

      const { error } = await supabase
        .from('orders')
        .insert({
          cafe_id: cafeId,
          table_id: tableId,
          items: orderItems,
          total_amount: getTotalAmount(),
          customer_name: customerName.trim(),
          customer_phone: customerEmail ? null : (customerPhone.trim() || null),
          customer_id: customerId,
          status: 'received',
          payment_status: paymentStatus
        });

      if (error) throw error;

      // Clear cart and form
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setOrderNotes('');
      setPaymentMethod(cafe?.require_online_payment ? 'online' : 'cash');
      setShowCheckout(false);

      toast({
        title: 'Order Placed Successfully!',
        description: paymentStatus === 'completed' 
          ? 'Payment confirmed. Your order has been sent to the kitchen.'
          : 'Your order has been sent to the kitchen. Please wait for confirmation.'
      });
    } catch (error) {
      console.error('Error placing order:', error);
      toast({
        title: 'Error',
        description: 'Failed to place order. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setPlacing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [cafeId, tableId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading menu...</p>
        </div>
      </div>
    );
  }

  if (!cafe || !table) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Invalid QR Code</h1>
          <p className="text-muted-foreground">This table or cafe could not be found.</p>
        </div>
      </div>
    );
  }

  if (!table.is_active) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Table Unavailable</h1>
          <p className="text-muted-foreground">This table is currently not accepting orders.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-primary/5 border-b">
        <div className="max-w-4xl mx-auto p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {cafe.logo && (
                <img src={cafe.logo} alt={cafe.name} className="w-12 h-12 rounded-full object-cover" />
              )}
              <div>
                <h1 className="text-2xl font-bold">{cafe.name}</h1>
                <p className="text-sm text-muted-foreground">{table.label}</p>
                {cafe.address && (
                  <p className="text-sm text-muted-foreground">{cafe.address}</p>
                )}
              </div>
            </div>
            <Button asChild variant="outline" size="sm">
              <a href="/customer-auth">Track Orders</a>
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4">
        {/* Menu Items */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold mb-4">Menu</h2>
          {menuItems.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">
              No menu items available at the moment
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {menuItems.map((item) => (
                <Card key={item.id}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1">
                        <h3 className="font-semibold">{item.name}</h3>
                        {item.description && (
                          <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                        )}
                        <p className="text-lg font-bold mt-2">₹{item.price}</p>
                        
                        <div className="flex items-center gap-2 mt-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => removeFromCart(item.id)}
                            disabled={!cart.find(cartItem => cartItem.id === item.id)}
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                          <span className="w-8 text-center">
                            {cart.find(cartItem => cartItem.id === item.id)?.quantity || 0}
                          </span>
                          <Button
                            size="sm"
                            onClick={() => addToCart(item)}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      {item.image && (
                        <img 
                          src={item.image} 
                          alt={item.name}
                          className="w-20 h-20 rounded-lg object-cover"
                        />
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Cart Summary */}
        {cart.length > 0 && (
          <div className="fixed bottom-0 left-0 right-0 bg-background border-t p-4">
            <div className="max-w-4xl mx-auto flex items-center justify-between">
              <div>
                <p className="font-semibold">
                  {cart.reduce((total, item) => total + item.quantity, 0)} items
                </p>
                <p className="text-sm text-muted-foreground">₹{getTotalAmount()}</p>
              </div>
              <Dialog open={showCheckout} onOpenChange={setShowCheckout}>
                <DialogTrigger asChild>
                  <Button>
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Checkout
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Place Your Order</DialogTitle>
                    <DialogDescription>
                      Review your order and provide your details
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-4">
                    {/* Order Summary */}
                    <div>
                      <h4 className="font-semibold mb-2">Order Summary</h4>
                      <div className="space-y-2">
                        {cart.map((item) => (
                          <div key={item.id} className="flex justify-between text-sm">
                            <span>{item.name} x{item.quantity}</span>
                            <span>₹{item.price * item.quantity}</span>
                          </div>
                        ))}
                        <div className="border-t pt-2 flex justify-between font-semibold">
                          <span>Total</span>
                          <span>₹{getTotalAmount()}</span>
                        </div>
                      </div>
                    </div>

                    {/* Customer Details */}
                    <div className="space-y-3">
                      <div>
                        <Label htmlFor="customer-name">Name *</Label>
                        <Input
                          id="customer-name"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Your name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="customer-phone">Phone or Email (Optional)</Label>
                        <Input
                          id="customer-phone"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="Your phone number or email"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Provide email to create account and track orders
                        </p>
                      </div>
                      <div>
                        <Label htmlFor="order-notes">Special Instructions (Optional)</Label>
                        <Textarea
                          id="order-notes"
                          value={orderNotes}
                          onChange={(e) => setOrderNotes(e.target.value)}
                          placeholder="Any special requests..."
                          rows={3}
                        />
                      </div>
                    </div>

                    {/* Payment Method Selection */}
                    {cafe && (cafe.allow_payment_choice && !cafe.require_online_payment) && (
                      <div className="space-y-3">
                        <Label>Payment Method</Label>
                        <RadioGroup value={paymentMethod} onValueChange={(value: 'online' | 'cash') => setPaymentMethod(value)}>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="cash" id="cash" />
                            <Label htmlFor="cash">Pay at Counter (Cash)</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="online" id="online" />
                            <Label htmlFor="online">Pay Online</Label>
                          </div>
                        </RadioGroup>
                        {paymentMethod === 'online' && (
                          <p className="text-xs text-muted-foreground">
                            You will be redirected to payment gateway after placing the order
                          </p>
                        )}
                        {paymentMethod === 'cash' && (
                          <p className="text-xs text-muted-foreground">
                            Please pay at the counter when your order is ready
                          </p>
                        )}
                      </div>
                    )}

                    {/* Show payment info for cafes with specific payment requirements */}
                    {cafe && cafe.require_online_payment && (
                      <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
                        <p className="text-sm font-medium">Online Payment Required</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          This cafe requires online payment for all orders
                        </p>
                      </div>
                    )}

                    {cafe && !cafe.allow_payment_choice && !cafe.require_online_payment && (
                      <div className="bg-muted rounded-lg p-3">
                        <p className="text-sm font-medium">Cash Payment Only</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Please pay at the counter when your order is ready
                        </p>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button 
                        onClick={placeOrder} 
                        disabled={placing || !customerName.trim()}
                        className="flex-1"
                      >
                        {placing ? 'Placing Order...' : 'Place Order'}
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={() => setShowCheckout(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}