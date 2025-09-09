import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';

interface Cafe {
  id: string;
  name: string;
  address: string;
  is_active: boolean;
  subscription_plan: string;
  owner_id: string;
  created_at: string;
}

export default function SuperAdminDashboard() {
  const { signOut } = useAuth();
  const [cafes, setCafes] = useState<Cafe[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCafes = async () => {
    try {
      const { data, error } = await supabase
        .from('cafes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCafes(data || []);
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

  useEffect(() => {
    fetchCafes();
  }, []);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">Super Admin Dashboard</h1>
            <p className="text-muted-foreground">Manage cafes and platform settings</p>
          </div>
          <Button onClick={signOut} variant="outline">
            Sign Out
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Cafes</CardTitle>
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
              <CardTitle className="text-sm font-medium">Basic Plans</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {cafes.filter(cafe => cafe.subscription_plan === 'basic').length}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Manage Cafes</CardTitle>
            <CardDescription>
              View and manage all registered cafes on the platform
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
                    <TableHead>Name</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cafes.map((cafe) => (
                    <TableRow key={cafe.id}>
                      <TableCell className="font-medium">{cafe.name}</TableCell>
                      <TableCell>{cafe.address}</TableCell>
                      <TableCell>
                        <Badge variant={cafe.subscription_plan === 'premium' ? 'default' : 'secondary'}>
                          {cafe.subscription_plan}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={cafe.is_active ? 'default' : 'destructive'}>
                          {cafe.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(cafe.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant={cafe.is_active ? 'destructive' : 'default'}
                          onClick={() => toggleCafeStatus(cafe.id, cafe.is_active)}
                        >
                          {cafe.is_active ? 'Deactivate' : 'Activate'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {cafes.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No cafes registered yet
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}