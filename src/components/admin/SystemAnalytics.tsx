import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, DollarSign, ShoppingCart, Users, Store, Clock } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface AnalyticsData {
  totalRevenue: number;
  totalOrders: number;
  totalUsers: number;
  totalCafes: number;
  revenueByDay: { day: string; revenue: number }[];
  ordersByStatus: { status: string; count: number }[];
  topCafes: { name: string; orders: number; revenue: number }[];
}

export default function SystemAnalytics() {
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    totalRevenue: 0,
    totalOrders: 0,
    totalUsers: 0,
    totalCafes: 0,
    revenueByDay: [],
    ordersByStatus: [],
    topCafes: []
  });
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      // Fetch basic counts
      const [ordersData, profilesData, cafesData] = await Promise.all([
        supabase.from('orders').select('total_amount, status, created_at, cafe_id'),
        supabase.from('profiles').select('id'),
        supabase.from('cafes').select('id, name')
      ]);

      if (ordersData.error) throw ordersData.error;
      if (profilesData.error) throw profilesData.error;
      if (cafesData.error) throw cafesData.error;

      const orders = ordersData.data || [];
      const profiles = profilesData.data || [];
      const cafes = cafesData.data || [];

      // Calculate totals
      const totalRevenue = orders
        .filter(order => order.status === 'served')
        .reduce((sum, order) => sum + (Number(order.total_amount) || 0), 0);

      // Get last 7 days revenue
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - i);
        return date.toISOString().split('T')[0];
      }).reverse();

      const revenueByDay = last7Days.map(day => {
        const dayRevenue = orders
          .filter(order => 
            order.created_at?.startsWith(day) && order.status === 'served'
          )
          .reduce((sum, order) => sum + (Number(order.total_amount) || 0), 0);
        
        return {
          day: new Date(day).toLocaleDateString('en-US', { weekday: 'short' }),
          revenue: dayRevenue
        };
      });

      // Orders by status
      const statusCounts = orders.reduce((acc, order) => {
        acc[order.status] = (acc[order.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const ordersByStatus = Object.entries(statusCounts).map(([status, count]) => ({
        status: status.charAt(0).toUpperCase() + status.slice(1),
        count
      }));

      // Top cafes by orders
      const cafeStats = orders.reduce((acc, order) => {
        const cafeId = order.cafe_id;
        if (!acc[cafeId]) {
          acc[cafeId] = { orders: 0, revenue: 0 };
        }
        acc[cafeId].orders += 1;
        if (order.status === 'served') {
          acc[cafeId].revenue += Number(order.total_amount) || 0;
        }
        return acc;
      }, {} as Record<string, { orders: number; revenue: number }>);

      const topCafes = Object.entries(cafeStats)
        .map(([cafeId, stats]) => {
          const cafe = cafes.find(c => c.id === cafeId);
          return {
            name: cafe?.name || 'Unknown Cafe',
            orders: stats.orders,
            revenue: stats.revenue
          };
        })
        .sort((a, b) => b.orders - a.orders)
        .slice(0, 5);

      setAnalytics({
        totalRevenue,
        totalOrders: orders.length,
        totalUsers: profiles.length,
        totalCafes: cafes.length,
        revenueByDay,
        ordersByStatus,
        topCafes
      });
    } catch (error) {
      console.error('Error fetching analytics:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch analytics data',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid gap-6 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{analytics.totalRevenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">From completed orders</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.totalOrders}</div>
            <p className="text-xs text-muted-foreground">All time orders</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.totalUsers}</div>
            <p className="text-xs text-muted-foreground">Registered users</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Cafes</CardTitle>
            <Store className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.totalCafes}</div>
            <p className="text-xs text-muted-foreground">Total cafes</p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Revenue Trend (Last 7 Days)
          </CardTitle>
          <CardDescription>Daily revenue from completed orders</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {analytics.revenueByDay.map((day, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <span className="font-medium">{day.day}</span>
                <span className="text-lg font-bold">₹{day.revenue.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Orders by Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Orders by Status
          </CardTitle>
          <CardDescription>Distribution of orders by their current status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {analytics.ordersByStatus.map((status, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <span className="font-medium">{status.status}</span>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold">{status.count}</span>
                  <span className="text-sm text-muted-foreground">orders</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Top Performing Cafes */}
      <Card>
        <CardHeader>
          <CardTitle>Top Performing Cafes</CardTitle>
          <CardDescription>Cafes with the highest order volume</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {analytics.topCafes.length > 0 ? (
              analytics.topCafes.map((cafe, index) => (
                <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <p className="font-medium">{cafe.name}</p>
                    <p className="text-sm text-muted-foreground">{cafe.orders} orders</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">₹{cafe.revenue.toFixed(2)}</p>
                    <p className="text-sm text-muted-foreground">revenue</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground text-center py-4">No cafe data available</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}