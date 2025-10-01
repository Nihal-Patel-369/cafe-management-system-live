import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Search, Eye, Settings, Store } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface Cafe {
  id: string;
  name: string;
  address: string;
  is_active: boolean;
  subscription_plan: string;
  owner_id: string;
  created_at: string;
  logo?: string;
  razorpay_key?: string;
  owner_email?: string;
  total_orders?: number;
  total_revenue?: number;
  otp_enabled?: boolean;
}

export default function CafeManagement() {
  const [cafes, setCafes] = useState<Cafe[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedCafe, setSelectedCafe] = useState<Cafe | null>(null);

  const fetchCafes = async () => {
    try {
      // Fetch cafes data
      const { data: cafesData, error: cafesError } = await supabase
        .from('cafes')
        .select('*')
        .order('created_at', { ascending: false });

      if (cafesError) throw cafesError;

      // Fetch profiles data to get owner emails
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, email');

      if (profilesError) throw profilesError;

      // Fetch orders data for each cafe
      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select('cafe_id, total_amount, status');

      if (ordersError) throw ordersError;

      const formattedCafes = cafesData?.map(cafe => {
        // Find owner email by matching owner_id with user_id in profiles
        const ownerProfile = profilesData?.find(profile => profile.user_id === cafe.owner_id);
        const cafeOrders = ordersData?.filter(order => order.cafe_id === cafe.id) || [];
        const totalOrders = cafeOrders.length;
        const totalRevenue = cafeOrders
          .filter(order => order.status === 'served')
          .reduce((sum, order) => sum + order.total_amount, 0);

        return {
          ...cafe,
          owner_email: ownerProfile?.email || 'Unknown',
          total_orders: totalOrders,
          total_revenue: totalRevenue
        };
      }) || [];

      setCafes(formattedCafes);
    } catch (error) {
      console.error('Error fetching cafes:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch cafes',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleCafeStatus = async (cafeId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('cafes')
        .update({ is_active: !currentStatus })
        .eq('id', cafeId);

      if (error) throw error;

      setCafes(cafes.map(cafe => 
        cafe.id === cafeId 
          ? { ...cafe, is_active: !currentStatus }
          : cafe
      ));

      toast({
        title: 'Success',
        description: `Cafe ${!currentStatus ? 'activated' : 'deactivated'} successfully`
      });
    } catch (error) {
      console.error('Error updating cafe status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update cafe status',
        variant: 'destructive'
      });
    }
  };

  const updateSubscriptionPlan = async (cafeId: string, newPlan: string) => {
    try {
      const { error } = await supabase
        .from('cafes')
        .update({ subscription_plan: newPlan })
        .eq('id', cafeId);

      if (error) throw error;

      setCafes(cafes.map(cafe => 
        cafe.id === cafeId 
          ? { ...cafe, subscription_plan: newPlan }
          : cafe
      ));

      toast({
        title: 'Success',
        description: 'Subscription plan updated successfully'
      });
    } catch (error) {
      console.error('Error updating subscription plan:', error);
      toast({
        title: 'Error',
        description: 'Failed to update subscription plan',
        variant: 'destructive'
      });
    }
  };

  const toggleOtpEnabled = async (cafeId: string, currentValue: boolean) => {
    try {
      const { error } = await supabase
        .from('cafes')
        .update({ otp_enabled: !currentValue })
        .eq('id', cafeId);

      if (error) throw error;

      setCafes(cafes.map(cafe => 
        cafe.id === cafeId 
          ? { ...cafe, otp_enabled: !currentValue }
          : cafe
      ));

      toast({
        title: 'Success',
        description: `OTP verification ${!currentValue ? 'enabled' : 'disabled'} successfully`
      });
    } catch (error) {
      console.error('Error toggling OTP:', error);
      toast({
        title: 'Error',
        description: 'Failed to update OTP setting',
        variant: 'destructive'
      });
    }
  };

  const filteredCafes = cafes.filter(cafe => {
    const matchesSearch = cafe.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         cafe.address.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'active' && cafe.is_active) ||
                         (statusFilter === 'inactive' && !cafe.is_active);
    return matchesSearch && matchesStatus;
  });

  useEffect(() => {
    fetchCafes();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search cafes by name or address..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Cafes</SelectItem>
            <SelectItem value="active">Active Only</SelectItem>
            <SelectItem value="inactive">Inactive Only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-6 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Cafes</CardTitle>
            <Store className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{cafes.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Cafes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {cafes.filter(cafe => cafe.is_active).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Premium Plans</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {cafes.filter(cafe => cafe.subscription_plan === 'premium').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ₹{cafes.reduce((sum, cafe) => sum + (cafe.total_revenue || 0), 0).toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cafe Management</CardTitle>
          <CardDescription>
            Manage all registered cafes, their subscriptions, and settings
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading cafes...</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cafe Name</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>OTP</TableHead>
                  <TableHead>Orders</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCafes.map((cafe) => (
                  <TableRow key={cafe.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{cafe.name}</p>
                        <p className="text-sm text-muted-foreground">{cafe.address}</p>
                      </div>
                    </TableCell>
                    <TableCell>{cafe.owner_email}</TableCell>
                    <TableCell>
                      <Badge variant={cafe.is_active ? 'default' : 'destructive'}>
                        {cafe.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={cafe.subscription_plan}
                        onValueChange={(value) => updateSubscriptionPlan(cafe.id, value)}
                      >
                        <SelectTrigger className="w-[100px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="basic">Basic</SelectItem>
                          <SelectItem value="premium">Premium</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={cafe.otp_enabled || false}
                        onCheckedChange={() => toggleOtpEnabled(cafe.id, cafe.otp_enabled || false)}
                      />
                    </TableCell>
                    <TableCell>{cafe.total_orders || 0}</TableCell>
                    <TableCell>₹{(cafe.total_revenue || 0).toFixed(2)}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedCafe(cafe)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Cafe Details</DialogTitle>
                              <DialogDescription>
                                View detailed information about {selectedCafe?.name}
                              </DialogDescription>
                            </DialogHeader>
                            {selectedCafe && (
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <Label>Name</Label>
                                    <p className="text-sm">{selectedCafe.name}</p>
                                  </div>
                                  <div>
                                    <Label>Owner Email</Label>
                                    <p className="text-sm">{selectedCafe.owner_email}</p>
                                  </div>
                                  <div>
                                    <Label>Address</Label>
                                    <p className="text-sm">{selectedCafe.address}</p>
                                  </div>
                                  <div>
                                    <Label>Created</Label>
                                    <p className="text-sm">
                                      {new Date(selectedCafe.created_at).toLocaleDateString()}
                                    </p>
                                  </div>
                                  <div>
                                    <Label>Total Orders</Label>
                                    <p className="text-sm">{selectedCafe.total_orders || 0}</p>
                                  </div>
                                  <div>
                                    <Label>Total Revenue</Label>
                                    <p className="text-sm">₹{(selectedCafe.total_revenue || 0).toFixed(2)}</p>
                                  </div>
                                </div>
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>
                        <Button
                          size="sm"
                          variant={cafe.is_active ? 'destructive' : 'default'}
                          onClick={() => toggleCafeStatus(cafe.id, cafe.is_active)}
                        >
                          {cafe.is_active ? 'Deactivate' : 'Activate'}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredCafes.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      {searchTerm || statusFilter !== 'all' ? 'No cafes match your filters' : 'No cafes registered yet'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}