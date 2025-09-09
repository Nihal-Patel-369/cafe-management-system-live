import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, DollarSign, ShoppingCart, Users } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface AnalyticsData {
  totalRevenue: number;
  totalOrders: number;
  totalUsers: number;
  totalCafes: number;
  revenueByDay: { day: string; revenue: number }[];
  ordersByStatus: { status: string; count: number; color: string }[];
  topCafes: { name: string; orders: number; revenue: number }[];
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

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
        .reduce((sum, order) => sum + order.total_amount, 0);
      
      const totalOrders = orders.length;
      const totalUsers = profiles.length;
      const totalCafes = cafes.length;

      // Revenue by day (last 7 days)
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - i);
        return date.toISOString().split('T')[0];
      }).reverse();

      const revenueByDay = last7Days.map(day => {
        const dayRevenue = orders
          .filter(order => 
            order.created_at.startsWith(day) && 
            order.status === 'served'
          )
          .reduce((sum, order) => sum + order.total_amount, 0);
        
        return {
          day: new Date(day).toLocaleDateString('en-US', { weekday: 'short' }),
          revenue: dayRevenue
        };
      });

      // Orders by status
      const statusCount = orders.reduce((acc, order) => {
        acc[order.status] = (acc[order.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const ordersByStatus = Object.entries(statusCount).map(([status, count], index) => ({
        status: status.charAt(0).toUpperCase() + status.slice(1),
        count,
        color: COLORS[index % COLORS.length]
      }));

      // Top cafes by orders and revenue
      const cafeStats = cafes.map(cafe => {
        const cafeOrders = orders.filter(order => order.cafe_id === cafe.id);
        const cafeRevenue = cafeOrders
          .filter(order => order.status === 'served')
          .reduce((sum, order) => sum + order.total_amount, 0);
        
        return {
          name: cafe.name,
          orders: cafeOrders.length,
          revenue: cafeRevenue
        };
      }).sort((a, b) => b.revenue - a.revenue).slice(0, 5);

      setAnalytics({
        totalRevenue,
        totalOrders,
        totalUsers,
        totalCafes,
        revenueByDay,
        ordersByStatus,
        topCafes: cafeStats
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
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-muted-foreground">Loading analytics...</p>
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
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.totalOrders}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.totalUsers}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Cafes</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.totalCafes}</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue Trend (Last 7 Days)</CardTitle>
            <CardDescription>Daily revenue across all cafes</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.revenueByDay}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip formatter={(value) => [`₹${value}`, 'Revenue']} />
                <Bar dataKey="revenue" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Orders by Status</CardTitle>
            <CardDescription>Distribution of order statuses</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={analytics.ordersByStatus}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {analytics.ordersByStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Top Cafes */}
      <Card>
        <CardHeader>
          <CardTitle>Top Performing Cafes</CardTitle>
          <CardDescription>Cafes ranked by revenue and order volume</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {analytics.topCafes.map((cafe, index) => (
              <div key={cafe.name} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-4">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-semibold">{cafe.name}</p>
                    <p className="text-sm text-muted-foreground">{cafe.orders} orders</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold">₹{cafe.revenue.toFixed(2)}</p>
                  <p className="text-sm text-muted-foreground">Revenue</p>
                </div>
              </div>
            ))}
            {analytics.topCafes.length === 0 && (
              <p className="text-center py-8 text-muted-foreground">No cafe data available</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}