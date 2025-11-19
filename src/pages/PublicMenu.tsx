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
import { Minus, Plus, ShoppingCart, Search, ChevronUp, ChevronDown, User, LogOut } from 'lucide-react';
import jsPDF from 'jspdf';
import OtpVerificationDialog from '@/components/order/OtpVerificationDialog';

interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  available: boolean;
  menus?: {
    title: string;
    logo_url?: string;
  };
}

interface Cafe {
  id: string;
  name: string;
  address?: string;
  logo?: string;
  require_online_payment: boolean;
  allow_payment_choice: boolean;
  otp_enabled?: boolean;
  generate_bill_on_order?: boolean;
  customer_login_required?: boolean;
  razorpay_key?: string;
  razorpay_secret?: string;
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
  const [menuTitle, setMenuTitle] = useState<string>('');
  const [menuLogo, setMenuLogo] = useState<string>('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCheckout, setShowCheckout] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cash'>('cash');
  const [placing, setPlacing] = useState(false);
  const [trackingOrderId, setTrackingOrderId] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<any>(null);
  const [showTracking, setShowTracking] = useState(false);
  const [checkoutMinimized, setCheckoutMinimized] = useState(false);
  const [showOtpDialog, setShowOtpDialog] = useState(false);
  const [pendingOrderId, setPendingOrderId] = useState('');
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<any>(null);

  const fetchData = async () => {
    if (!cafeId || !tableId) {
      setLoading(false);
      return;
    }

    try {
      // Fetch cafe details
      const { data: cafeData, error: cafeError } = await supabase
        .from('cafes')
        .select('id, name, address, logo, require_online_payment, allow_payment_choice, otp_enabled, generate_bill_on_order, customer_login_required, razorpay_key')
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
        .select(`
          *,
          menus!inner(
            title,
            logo_url
          )
        `)
        .eq('cafe_id', cafeId)
        .eq('available', true)
        .order('name');

      if (menuError) throw menuError;
      setMenuItems(menuItemsData || []);
      
      // Set menu title and logo from first menu item
      if (menuItemsData && menuItemsData.length > 0) {
        const firstItem = menuItemsData[0];
        setMenuTitle(firstItem.menus?.title || 'Menu');
        setMenuLogo(firstItem.menus?.logo_url || '');
      }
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

  const generateBill = (order: any) => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(18);
    doc.text(cafe?.name || 'Restaurant', 20, 30);
    doc.setFontSize(12);
    doc.text(cafe?.address || '', 20, 40);
    
    // Order details
    doc.setFontSize(14);
    doc.text(`Order ID: ${order.id.slice(-8).toUpperCase()}`, 20, 60);
    doc.text(`Date: ${new Date(order.created_at || Date.now()).toLocaleDateString()}`, 20, 70);
    doc.text(`Time: ${new Date(order.created_at || Date.now()).toLocaleTimeString()}`, 20, 80);
    doc.text(`Customer: ${order.customer_name}`, 20, 90);
    doc.text(`Table: ${table?.label}`, 20, 100);
    
    // Items
    doc.text('Items:', 20, 120);
    let yPos = 130;
    
    if (Array.isArray(order.items)) {
      order.items.forEach((item: any) => {
        doc.text(`${item.name} x ${item.quantity}`, 20, yPos);
        doc.text(`₹${(item.price * item.quantity).toFixed(2)}`, 150, yPos);
        yPos += 10;
      });
    }
    
    // Total
    yPos += 10;
    doc.setFontSize(14);
    doc.text(`Total: ₹${order.total_amount.toFixed(2)}`, 20, yPos);
    doc.text(`Payment: ${order.payment_status === 'completed' ? 'Paid' : 'Pending'}`, 20, yPos + 10);
    
    // Save the PDF
    doc.save(`Order-${order.id.slice(-8).toUpperCase()}-Bill.pdf`);
  };

  const trackOrder = async () => {
    if (!trackingOrderId.trim()) {
      toast({
        title: 'Order ID Required',
        description: 'Please enter your order ID',
        variant: 'destructive'
      });
      return;
    }

    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          items,
          total_amount,
          status,
          payment_status,
          customer_name,
          created_at,
          special_instructions,
          cafes!inner(name)
        `)
        .ilike('id', `%${trackingOrderId.trim()}%`)
        .single();

      if (error) throw error;

      setTrackedOrder(data);
      toast({
        title: 'Order Found!',
        description: `Order status: ${data.status}`
      });
    } catch (error) {
      console.error('Error tracking order:', error);
      toast({
        title: 'Order Not Found',
        description: 'Please check your order ID and try again',
        variant: 'destructive'
      });
      setTrackedOrder(null);
    }
  };

  const initiateRazorpayPayment = async () => {
    if (!razorpayLoaded) {
      toast({
        title: 'Payment Gateway Loading',
        description: 'Please wait a moment and try again',
        variant: 'destructive'
      });
      return;
    }

    if (!cafe?.razorpay_key) {
      toast({
        title: 'Payment Not Available',
        description: 'Online payment is not configured for this cafe',
        variant: 'destructive'
      });
      return;
    }

    const amount = getTotalAmount();
    
    const options = {
      key: cafe.razorpay_key,
      amount: Math.round(amount * 100), // Amount in paise
      currency: 'INR',
      name: cafe.name,
      description: `Order at ${table?.label}`,
      image: cafe.logo,
      handler: async function (response: any) {
        console.log('Payment successful:', response);
        // Payment successful - now create order
        await handlePaymentSuccess(response.razorpay_payment_id);
      },
      prefill: {
        name: customerName,
        contact: customerPhone
      },
      theme: {
        color: '#3399cc'
      },
      modal: {
        ondismiss: function() {
          setPlacing(false);
          toast({
            title: 'Payment Cancelled',
            description: 'Your order was not placed',
            variant: 'destructive'
          });
        }
      }
    };

    try {
      const razorpay = new (window as any).Razorpay(options);
      razorpay.on('payment.failed', function (response: any) {
        console.error('Payment failed:', response.error);
        setPlacing(false);
        toast({
          title: 'Payment Failed',
          description: response.error.description || 'Please try again',
          variant: 'destructive'
        });
      });
      razorpay.open();
    } catch (error) {
      console.error('Razorpay error:', error);
      setPlacing(false);
      toast({
        title: 'Payment Error',
        description: 'Failed to open payment gateway',
        variant: 'destructive'
      });
    }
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

    // MANDATORY: Customer must be logged in and have a profile to place order
    if (!user || userProfile?.role !== 'customer') {
      toast({
        title: 'Login Required',
        description: 'Please create an account or sign in to place your order',
        variant: 'destructive'
      });
      // Store current URL for redirect after login
      localStorage.setItem('returnUrl', window.location.pathname + window.location.search);
      window.location.href = '/customer-auth';
      return;
    }

    // Validate phone number if OTP is enabled
    if (cafe?.otp_enabled && !customerPhone.trim()) {
      toast({
        title: 'Phone Number Required',
        description: 'Phone number is required for order verification',
        variant: 'destructive'
      });
      return;
    }

    // If online payment is required, process payment first
    if (cafe?.require_online_payment) {
      setPlacing(true);
      await initiateRazorpayPayment();
      return;
    }

    // If payment choice is available and user chose online payment
    if (cafe?.allow_payment_choice && paymentMethod === 'online') {
      setPlacing(true);
      await initiateRazorpayPayment();
      return;
    }

    // Place order directly for cash payment
    await createOrder('pending', null);
  };

  const handlePaymentSuccess = async (paymentId?: string) => {
    // This is called after successful online payment
    await createOrder('completed', paymentId);
  };

  const createOrder = async (paymentStatus: 'pending' | 'completed', paymentId: string | null) => {
    setPlacing(true);

    try {
      // Validate required parameters
      if (!cafeId || !tableId) {
        throw new Error('Missing cafe or table information');
      }

      // Fetch table's assigned chef
      const { data: tableData } = await supabase
        .from('tables')
        .select('assigned_chef_id')
        .eq('id', tableId)
        .single();

      const orderItems = cart.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity
      }));

      // Check if customer provided email for account creation
      const customerEmail = customerPhone.includes('@') ? customerPhone : null;

      const clientOrderId = crypto.randomUUID();

      const { error } = await supabase
        .from('orders')
        .insert({
          id: clientOrderId,
          cafe_id: cafeId,
          table_id: tableId,
          customer_id: user?.id || null,
          assigned_chef_id: tableData?.assigned_chef_id || null,
          items: orderItems,
          total_amount: getTotalAmount(),
          customer_name: customerName.trim(),
          customer_phone: customerEmail ? null : (customerPhone.trim() || null),
          special_instructions: orderNotes.trim() || null,
          status: 'received',
          payment_status: paymentStatus,
          payment_id: paymentId
        });

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      // If OTP is enabled, show OTP dialog instead of completing order
      if (cafe?.otp_enabled) {
        setPendingOrderId(clientOrderId);
        setShowOtpDialog(true);
        setPlacing(false);
        toast({
          title: 'Verify Your Order',
          description: 'Please enter the verification code sent to your phone'
        });
        return;
      }

      // Generate and download bill if cafe setting allows it
      if (cafe?.generate_bill_on_order !== false) {
        const orderForBill = {
          id: clientOrderId,
          items: orderItems,
          total_amount: getTotalAmount(),
          payment_status: paymentStatus,
          customer_name: customerName.trim(),
          created_at: new Date().toISOString(),
        };
        generateBill(orderForBill);
      }

      // Clear cart and form
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setOrderNotes('');
      setPaymentMethod(cafe?.require_online_payment ? 'online' : 'cash');
      setShowCheckout(false);

      toast({
        title: 'Order Placed Successfully!',
        description: `Order ID: ${clientOrderId.slice(-8).toUpperCase()} | ${paymentStatus === 'completed' 
          ? 'Payment confirmed. Your order has been sent to the kitchen.'
          : 'Your order has been sent to the kitchen. Please wait for confirmation.'}`
      });
    } catch (error) {
      console.error('Error placing order:', error);
      const message = (error as any)?.message || 'Failed to place order. Please try again.';
      toast({
        title: 'Failed to place order',
        description: message,
        variant: 'destructive'
      });
    } finally {
      setPlacing(false);
    }
  };

  const handleOtpVerified = () => {
    setShowOtpDialog(false);
    
    // Generate bill after verification if cafe setting allows it
    if (cafe?.generate_bill_on_order !== false) {
      const orderForBill = {
        id: pendingOrderId,
        items: cart.map(item => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity
        })),
        total_amount: getTotalAmount(),
        payment_status: paymentMethod === 'online' ? 'completed' : 'pending',
        customer_name: customerName.trim(),
        created_at: new Date().toISOString(),
      };
      generateBill(orderForBill);
    }

    // Clear cart and form
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setOrderNotes('');
    setPaymentMethod(cafe?.require_online_payment ? 'online' : 'cash');
    setShowCheckout(false);
    setPendingOrderId('');

    toast({
      title: 'Order Confirmed!',
      description: `Your order has been sent to the kitchen.`
    });
  };

  const handleOtpCancelled = async () => {
    setShowOtpDialog(false);
    
    // Delete the pending order
    if (pendingOrderId) {
      await supabase
        .from('orders')
        .delete()
        .eq('id', pendingOrderId);
    }
    
    setPendingOrderId('');
    setPlacing(false);
    
    toast({
      title: 'Order Cancelled',
      description: 'Your order has been cancelled'
    });
  };

  useEffect(() => {
    fetchData();
    
    // Load Razorpay script
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => setRazorpayLoaded(true);
    document.body.appendChild(script);
    
    // Check for current user session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setUser(session?.user || null);
      if (session?.user) {
        setCustomerName(session.user.user_metadata?.name || '');
        
        // Fetch user profile to check role
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', session.user.id)
          .single();
        
        setUserProfile(profileData);
      }
    });
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setUser(session?.user || null);
        if (session?.user) {
          setCustomerName(session.user.user_metadata?.name || '');
          
          // Fetch user profile to check role
          const { data: profileData } = await supabase
            .from('profiles')
            .select('*')
            .eq('user_id', session.user.id)
            .single();
          
          setUserProfile(profileData);
        } else {
          setUserProfile(null);
        }
      }
    );
    
    return () => {
      if (script && document.body.contains(script)) {
        document.body.removeChild(script);
      }
      subscription.unsubscribe();
    };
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
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground">
        <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
          <div className="flex flex-col lg:flex-row items-start lg:items-center gap-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 flex-1">
              {(cafe.logo || menuLogo) && (
                <div className="relative flex-shrink-0">
                  <img 
                    src={menuLogo || cafe.logo} 
                    alt={menuTitle || cafe.name} 
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-4 border-white/20 shadow-lg" 
                  />
                  <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent to-white/20"></div>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-1 break-words">{cafe.name}</h1>
                <p className="text-primary-foreground/90 text-base sm:text-lg">{menuTitle}</p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <Badge variant="secondary" className="bg-white/20 text-primary-foreground border-white/30 text-xs sm:text-sm">
                    {table.label}
                  </Badge>
                  {cafe.address && (
                    <p className="text-xs sm:text-sm text-primary-foreground/80 break-words">{cafe.address}</p>
                  )}
                </div>
              </div>
            </div>
            <div className="w-full sm:w-auto flex flex-col sm:flex-row gap-2">
              {/* Sign In/Account Button - Only show for customers */}
              {!user ? (
                <Button 
                  variant="secondary" 
                  size="lg" 
                  className="bg-white/90 text-primary hover:bg-white w-full sm:w-auto flex items-center justify-center gap-2"
                  onClick={() => {
                    localStorage.setItem('returnUrl', window.location.pathname);
                    window.location.href = '/customer-auth';
                  }}
                >
                  <User className="h-5 w-5" />
                  Sign In
                </Button>
              ) : userProfile?.role === 'customer' ? (
                <div className="flex gap-2">
                  <Button 
                    variant="secondary" 
                    size="lg" 
                    className="bg-white/90 text-primary hover:bg-white flex items-center gap-2"
                    onClick={() => window.location.href = '/customer-orders'}
                  >
                    <User className="h-5 w-5" />
                    <span className="hidden sm:inline">My Account</span>
                  </Button>
                  <Button 
                    variant="secondary" 
                    size="lg" 
                    className="bg-white/90 text-primary hover:bg-white"
                    onClick={async () => {
                      await supabase.auth.signOut();
                      toast({
                        title: 'Signed Out',
                        description: 'You have been signed out successfully'
                      });
                    }}
                  >
                    <LogOut className="h-5 w-5" />
                  </Button>
                </div>
              ) : null}
              
              <Dialog open={showTracking} onOpenChange={setShowTracking}>
                <DialogTrigger asChild>
                  <Button variant="secondary" size="lg" className="bg-white text-primary hover:bg-white/90 w-full sm:w-auto flex items-center justify-center gap-2">
                    <Search className="h-5 w-5" />
                    Track Order
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Track Your Order</DialogTitle>
                    <DialogDescription>
                      Enter your order ID to check status
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="order-id">Order ID</Label>
                      <Input
                        id="order-id"
                        value={trackingOrderId}
                        onChange={(e) => setTrackingOrderId(e.target.value)}
                        placeholder="e.g. A1B2C3D4"
                        className="mt-1"
                      />
                    </div>
                    <Button onClick={trackOrder} className="w-full">
                      Track Order
                    </Button>
                    
                    {trackedOrder && (
                      <div className="mt-4 p-4 bg-muted rounded-lg">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <p className="font-semibold">Order #{trackedOrder.id.slice(-8).toUpperCase()}</p>
                            <p className="text-sm text-muted-foreground">{trackedOrder.cafes.name}</p>
                          </div>
                          <Badge variant={
                            trackedOrder.status === 'served' ? 'default' :
                            trackedOrder.status === 'ready' ? 'secondary' :
                            trackedOrder.status === 'preparing' ? 'outline' : 'destructive'
                          }>
                            {trackedOrder.status}
                          </Badge>
                        </div>
                        
                        <div className="space-y-2 text-sm">
                          <p><strong>Customer:</strong> {trackedOrder.customer_name}</p>
                          <p><strong>Total:</strong> ₹{trackedOrder.total_amount}</p>
                          <p><strong>Ordered:</strong> {new Date(trackedOrder.created_at).toLocaleString()}</p>
                          {trackedOrder.special_instructions && (
                            <p><strong>Instructions:</strong> {trackedOrder.special_instructions}</p>
                          )}
                        </div>
                        
                        <div className="mt-3">
                          <p className="text-sm font-medium mb-1">Items:</p>
                          {Array.isArray(trackedOrder.items) && trackedOrder.items.map((item: any, index: number) => (
                            <div key={index} className="text-sm text-muted-foreground flex justify-between">
                              <span>{item.name} x {item.quantity}</span>
                              <span>₹{(item.price * item.quantity).toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      </div>

      {/* Download App Banner - Only show for customers */}
      {user && userProfile?.role === 'customer' && (
        <div className="max-w-6xl mx-auto px-4 py-4">
          <Card className="bg-gradient-to-r from-primary/10 via-primary/5 to-background border-primary/20">
            <CardContent className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-center sm:text-left">
                <h3 className="font-semibold text-lg mb-1">📱 Track Your Orders Anytime!</h3>
                <p className="text-sm text-muted-foreground">
                  Download our app to easily track all your orders, view history, and get instant updates
                </p>
              </div>
              <Button variant="default" size="lg" className="whitespace-nowrap" asChild>
                <a href="/customer-orders">View My Orders</a>
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
        {/* Menu Section */}
        <div className="mb-8 pb-32">
          <div className="text-center mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent mb-2">
              Our Menu
            </h2>
            <div className="w-20 sm:w-24 h-1 bg-gradient-to-r from-primary to-primary/50 mx-auto rounded-full"></div>
          </div>
          
          {menuItems.length === 0 ? (
            <Card className="border-dashed border-2">
              <CardContent className="py-16">
                <div className="text-center">
                  <ShoppingCart className="h-16 w-16 mx-auto text-muted-foreground mb-4 opacity-50" />
                  <h3 className="text-xl font-semibold mb-2">No Menu Items Available</h3>
                  <p className="text-muted-foreground">
                    We're working on updating our menu. Please check back soon!
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {menuItems.map((item) => {
                const cartItem = cart.find(cartItem => cartItem.id === item.id);
                const quantity = cartItem?.quantity || 0;
                
                return (
                  <Card key={item.id} className="group hover:shadow-xl transition-all duration-300 border-0 shadow-lg overflow-hidden">
                    <div className="relative">
                      {item.image ? (
                        <div className="relative h-48 overflow-hidden">
                          <img 
                            src={item.image} 
                            alt={item.name}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                        </div>
                      ) : (
                        <div className="h-48 bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                          <ShoppingCart className="h-16 w-16 text-primary/30" />
                        </div>
                      )}
                      
                      {/* Quantity Badge */}
                      {quantity > 0 && (
                        <div className="absolute top-3 right-3">
                          <Badge className="bg-primary text-primary-foreground px-3 py-1 text-sm font-bold shadow-lg">
                            {quantity}
                          </Badge>
                        </div>
                      )}
                    </div>
                    
                    <CardContent className="p-6">
                      <div className="space-y-4">
                        <div>
                          <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">
                            {item.name}
                          </h3>
                          {item.description && (
                            <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                              {item.description}
                            </p>
                          )}
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="text-2xl font-bold text-primary">
                            ₹{item.price.toLocaleString()}
                          </div>
                          
                          <div className="flex items-center gap-3">
                            {quantity > 0 && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => removeFromCart(item.id)}
                                className="w-8 h-8 p-0 hover:bg-destructive hover:text-destructive-foreground"
                              >
                                <Minus className="h-4 w-4" />
                              </Button>
                            )}
                            
                            {quantity > 0 && (
                              <span className="min-w-8 text-center font-bold text-lg">
                                {quantity}
                              </span>
                            )}
                            
                            <Button
                              size="sm"
                              onClick={() => addToCart(item)}
                              className="w-8 h-8 p-0 bg-primary hover:bg-primary/90 shadow-lg"
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Floating Cart Summary */}
      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-lg border-t border-border/50 shadow-2xl z-50 transition-transform duration-300">
          {checkoutMinimized ? (
            // Minimized view
            <div className="p-3">
              <div className="max-w-6xl mx-auto flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center font-bold text-sm">
                    {cart.reduce((total, item) => total + item.quantity, 0)}
                  </div>
                  <div>
                    <p className="font-bold text-sm">₹{getTotalAmount().toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Dialog open={showCheckout} onOpenChange={setShowCheckout}>
                    <DialogTrigger asChild>
                      <Button size="sm" className="bg-primary hover:bg-primary/90">
                        Checkout
                      </Button>
                    </DialogTrigger>
                    {/* ... keep existing dialog content ... */}
                  </Dialog>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setCheckoutMinimized(false)}
                    className="p-1"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            // Full view
            <div className="p-4">
              <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4 w-full sm:w-auto">
                  <div className="bg-primary text-primary-foreground rounded-full w-10 h-10 flex items-center justify-center font-bold flex-shrink-0">
                    {cart.reduce((total, item) => total + item.quantity, 0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-base sm:text-lg truncate">
                      ₹{getTotalAmount().toLocaleString()}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {cart.length} item{cart.length > 1 ? 's' : ''} in cart
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Dialog open={showCheckout} onOpenChange={setShowCheckout}>
                    <DialogTrigger asChild>
                      <Button size="lg" className="bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-primary-foreground shadow-lg">
                        <ShoppingCart className="h-5 w-5 mr-2" />
                        Checkout
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="mx-4 sm:mx-0 max-w-md max-h-[90vh] overflow-y-auto bg-white/95 backdrop-blur-lg">
                <DialogHeader>
                  <DialogTitle className="text-2xl bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                    Complete Your Order
                  </DialogTitle>
                  <DialogDescription className="text-base">
                    Review your selection and provide your details
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-6">
                  {/* Order Summary */}
                  <Card className="border-primary/20">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <ShoppingCart className="h-5 w-5 text-primary" />
                        Order Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {cart.map((item) => (
                          <div key={item.id} className="flex justify-between items-center p-3 bg-primary/5 rounded-lg">
                            <div>
                              <p className="font-medium">{item.name}</p>
                              <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                            </div>
                            <p className="font-bold text-primary">₹{(item.price * item.quantity).toLocaleString()}</p>
                          </div>
                        ))}
                        <div className="border-t pt-3 flex justify-between items-center bg-gradient-to-r from-primary/10 to-primary/5 p-3 rounded-lg">
                          <span className="text-lg font-bold">Total</span>
                          <span className="text-xl font-bold text-primary">₹{getTotalAmount().toLocaleString()}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Customer Details */}
                  <Card className="border-primary/20">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">Your Details</CardTitle>
                      {!user && (
                        <p className="text-sm text-muted-foreground">
                          Want to track your order? <Button 
                            variant="link" 
                            className="h-auto p-0 text-primary font-medium"
                            onClick={() => window.location.href = '/customer-auth'}
                          >
                            Sign in or create account
                          </Button>
                        </p>
                      )}
                      {user && (
                        <p className="text-sm text-green-600 flex items-center gap-1">
                          ✓ Signed in - Your order will be saved to your history
                        </p>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="customer-name" className="text-sm font-medium">Name *</Label>
                        <Input
                          id="customer-name"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Your name"
                          className="border-primary/30 focus:border-primary"
                          disabled={!!user}
                        />
                      </div>
                      {!user && (
                        <>
                          <div className="space-y-2">
                            <Label htmlFor="customer-phone" className="text-sm font-medium">Phone or Email (Optional)</Label>
                            <Input
                              id="customer-phone"
                              value={customerPhone}
                              onChange={(e) => setCustomerPhone(e.target.value)}
                              placeholder="Your phone number or email"
                              className="border-primary/30 focus:border-primary"
                            />
                          </div>
                        </>
                      )}
                      <div className="space-y-2">
                        <Label htmlFor="order-notes" className="text-sm font-medium">Special Instructions (Optional)</Label>
                        <Textarea
                          id="order-notes"
                          value={orderNotes}
                          onChange={(e) => setOrderNotes(e.target.value)}
                          placeholder="Any special requests or dietary preferences..."
                          rows={3}
                          className="border-primary/30 focus:border-primary"
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Payment Method Selection */}
                  {cafe && (cafe.allow_payment_choice && !cafe.require_online_payment) && (
                    <Card className="border-primary/20">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg">Payment Method</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <RadioGroup value={paymentMethod} onValueChange={(value: 'online' | 'cash') => setPaymentMethod(value)}>
                          <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-primary/5 transition-colors">
                            <RadioGroupItem value="cash" id="cash" />
                            <Label htmlFor="cash" className="flex-1 cursor-pointer">
                              <div>
                                <p className="font-medium">Pay at Counter</p>
                                <p className="text-sm text-muted-foreground">Cash payment when you receive your order</p>
                              </div>
                            </Label>
                          </div>
                          <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-primary/5 transition-colors">
                            <RadioGroupItem value="online" id="online" />
                            <Label htmlFor="online" className="flex-1 cursor-pointer">
                              <div>
                                <p className="font-medium">Pay Online</p>
                                <p className="text-sm text-muted-foreground">Secure online payment via Razorpay</p>
                              </div>
                            </Label>
                          </div>
                        </RadioGroup>
                      </CardContent>
                    </Card>
                  )}

                  {cafe?.require_online_payment && (
                    <Card className="border-amber-200 bg-amber-50">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 text-amber-800">
                          <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                          <p className="text-sm font-medium">Online payment required for this cafe</p>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3 pt-4">
                    <Button
                      onClick={() => setShowCheckout(false)}
                      variant="outline"
                      className="order-2 sm:order-1 sm:flex-1"
                      disabled={placing}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={placeOrder}
                      disabled={placing || !customerName.trim() || cart.length === 0}
                      className="order-1 sm:order-2 sm:flex-1 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary"
                    >
                      {placing ? (
                        <div className="flex items-center gap-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Processing...
                        </div>
                      ) : (
                        `Place Order • ₹${getTotalAmount().toLocaleString()}`
                      )}
                    </Button>
                  </div>
                </div>
                    </DialogContent>
                  </Dialog>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setCheckoutMinimized(true)}
                    className="p-1"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* OTP Verification Dialog */}
      {showOtpDialog && (
        <OtpVerificationDialog
          open={showOtpDialog}
          orderId={pendingOrderId}
          customerPhone={customerPhone}
          onVerified={handleOtpVerified}
          onCancel={handleOtpCancelled}
        />
      )}
    </div>
  );
}