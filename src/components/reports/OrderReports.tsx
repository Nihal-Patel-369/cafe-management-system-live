import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CalendarIcon, Download, BarChart3 } from 'lucide-react';
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, subDays, subWeeks, subMonths, subYears } from 'date-fns';
import { cn } from '@/lib/utils';
import jsPDF from 'jspdf';

interface OrderData {
  id: string;
  total_amount: number;
  status: string;
  payment_status: string;
  customer_name?: string;
  customer_phone?: string;
  created_at: string;
  items: any;
}

interface ReportStats {
  totalOrders: number;
  totalRevenue: number;
  completedOrders: number;
  pendingOrders: number;
  averageOrderValue: number;
}

export default function OrderReports() {
  const { profile } = useAuth();
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<OrderData[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom'>('daily');
  const [customStartDate, setCustomStartDate] = useState<Date>();
  const [customEndDate, setCustomEndDate] = useState<Date>();
  const [stats, setStats] = useState<ReportStats>({
    totalOrders: 0,
    totalRevenue: 0,
    completedOrders: 0,
    pendingOrders: 0,
    averageOrderValue: 0
  });

  useEffect(() => {
    if (profile?.cafe_id) {
      fetchOrders();
    }
  }, [profile?.cafe_id]);

  useEffect(() => {
    filterOrdersByDateRange();
  }, [orders, dateRange, customStartDate, customEndDate]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('cafe_id', profile?.cafe_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDateRange = () => {
    const now = new Date();
    
    switch (dateRange) {
      case 'daily':
        return { start: startOfDay(now), end: endOfDay(now) };
      case 'weekly':
        return { start: startOfWeek(now), end: endOfWeek(now) };
      case 'monthly':
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case 'yearly':
        return { start: startOfYear(now), end: endOfYear(now) };
      case 'custom':
        return { 
          start: customStartDate ? startOfDay(customStartDate) : startOfDay(now),
          end: customEndDate ? endOfDay(customEndDate) : endOfDay(now)
        };
      default:
        return { start: startOfDay(now), end: endOfDay(now) };
    }
  };

  const filterOrdersByDateRange = () => {
    const { start, end } = getDateRange();
    
    const filtered = orders.filter(order => {
      const orderDate = new Date(order.created_at);
      return orderDate >= start && orderDate <= end;
    });

    setFilteredOrders(filtered);
    calculateStats(filtered);
  };

  const calculateStats = (ordersData: OrderData[]) => {
    const totalOrders = ordersData.length;
    const totalRevenue = ordersData.reduce((sum, order) => sum + Number(order.total_amount), 0);
    const completedOrders = ordersData.filter(order => order.status === 'served').length;
    const pendingOrders = ordersData.filter(order => order.status !== 'served').length;
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    setStats({
      totalOrders,
      totalRevenue,
      completedOrders,
      pendingOrders,
      averageOrderValue
    });
  };

  const downloadPDF = () => {
    const doc = new jsPDF();
    const { start, end } = getDateRange();
    
    // Title
    doc.setFontSize(20);
    doc.text('Order Report', 20, 20);
    
    // Date range
    doc.setFontSize(12);
    doc.text(`Period: ${format(start, 'dd/MM/yyyy')} - ${format(end, 'dd/MM/yyyy')}`, 20, 35);
    
    // Stats
    doc.setFontSize(14);
    doc.text('Summary:', 20, 50);
    doc.setFontSize(12);
    doc.text(`Total Orders: ${stats.totalOrders}`, 20, 65);
    doc.text(`Total Revenue: ₹${stats.totalRevenue.toFixed(2)}`, 20, 75);
    doc.text(`Completed Orders: ${stats.completedOrders}`, 20, 85);
    doc.text(`Pending Orders: ${stats.pendingOrders}`, 20, 95);
    doc.text(`Average Order Value: ₹${stats.averageOrderValue.toFixed(2)}`, 20, 105);
    
    // Orders table header
    doc.setFontSize(14);
    doc.text('Orders:', 20, 125);
    
    let yPos = 140;
    doc.setFontSize(10);
    
    filteredOrders.forEach((order, index) => {
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }
      
      const orderDate = format(new Date(order.created_at), 'dd/MM/yyyy HH:mm');
      doc.text(`${orderDate} | ₹${order.total_amount} | ${order.status} | ${order.customer_name || 'N/A'}`, 20, yPos);
      yPos += 10;
    });
    
    doc.save(`order-report-${format(new Date(), 'dd-MM-yyyy')}.pdf`);
  };

  const downloadCSV = () => {
    const { start, end } = getDateRange();
    const csvContent = [
      ['Date', 'Time', 'Order ID', 'Customer', 'Phone', 'Amount', 'Status', 'Payment Status'].join(','),
      ...filteredOrders.map(order => [
        format(new Date(order.created_at), 'dd/MM/yyyy'),
        format(new Date(order.created_at), 'HH:mm'),
        order.id,
        order.customer_name || 'N/A',
        order.customer_phone || 'N/A',
        order.total_amount,
        order.status,
        order.payment_status
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `order-report-${format(new Date(), 'dd-MM-yyyy')}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Order Reports & Analytics
          </CardTitle>
          <CardDescription>View and download detailed reports of your cafe orders</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-2">
              <label className="text-sm font-medium">Time Period</label>
              <Select value={dateRange} onValueChange={(value: any) => setDateRange(value)}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Today</SelectItem>
                  <SelectItem value="weekly">This Week</SelectItem>
                  <SelectItem value="monthly">This Month</SelectItem>
                  <SelectItem value="yearly">This Year</SelectItem>
                  <SelectItem value="custom">Custom Range</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {dateRange === 'custom' && (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Start Date</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("w-40 justify-start text-left", !customStartDate && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {customStartDate ? format(customStartDate, "dd/MM/yyyy") : "Select date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={customStartDate}
                        onSelect={setCustomStartDate}
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">End Date</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("w-40 justify-start text-left", !customEndDate && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {customEndDate ? format(customEndDate, "dd/MM/yyyy") : "Select date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={customEndDate}
                        onSelect={setCustomEndDate}
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </>
            )}

            <div className="flex gap-2">
              <Button onClick={downloadPDF} variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                PDF
              </Button>
              <Button onClick={downloadCSV} variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                CSV
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-primary">{stats.totalOrders}</div>
            <p className="text-xs text-muted-foreground">Total Orders</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">₹{stats.totalRevenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Total Revenue</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-blue-600">{stats.completedOrders}</div>
            <p className="text-xs text-muted-foreground">Completed Orders</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-yellow-600">{stats.pendingOrders}</div>
            <p className="text-xs text-muted-foreground">Pending Orders</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-purple-600">₹{stats.averageOrderValue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Avg Order Value</p>
          </CardContent>
        </Card>
      </div>

      {/* Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle>Order Details</CardTitle>
          <CardDescription>
            Showing {filteredOrders.length} orders for the selected period
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {format(new Date(order.created_at), 'dd/MM/yyyy')}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {format(new Date(order.created_at), 'HH:mm')}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{order.customer_name || 'Guest'}</div>
                        {order.customer_phone && (
                          <div className="text-sm text-muted-foreground">{order.customer_phone}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">₹{order.total_amount}</TableCell>
                    <TableCell>
                      <Badge variant={
                        order.status === 'served' ? 'default' :
                        order.status === 'preparing' ? 'secondary' :
                        order.status === 'ready' ? 'outline' : 'destructive'
                      }>
                        {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={
                        order.payment_status === 'completed' ? 'default' :
                        order.payment_status === 'pending' ? 'secondary' : 'destructive'
                      }>
                        {order.payment_status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {filteredOrders.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No orders found for the selected period
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}