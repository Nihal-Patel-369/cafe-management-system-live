import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import QRCode from 'qrcode';
import { Download, Plus, Eye, Trash2, RefreshCw } from 'lucide-react';
import TableHistoryDialog from './TableHistoryDialog';

interface Table {
  id: string;
  label: string;
  cafe_id: string;
  qr_url?: string;
  is_active: boolean;
  created_at: string;
  assigned_chef_id?: string;
}

interface StaffMember {
  id: string;
  email: string;
}

export default function TableManagement() {
  const { profile } = useAuth();
  const [tables, setTables] = useState<Table[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTableLabel, setNewTableLabel] = useState('');

  const fetchTables = async () => {
    if (!profile?.cafe_id) return;

    try {
      const { data, error } = await supabase
        .from('tables')
        .select('*')
        .eq('cafe_id', profile.cafe_id)
        .order('label');

      if (error) throw error;
      setTables(data || []);
    } catch (error) {
      console.error('Error fetching tables:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch tables',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchStaff = async () => {
    if (!profile?.cafe_id) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email')
        .eq('cafe_id', profile.cafe_id)
        .eq('role', 'staff')
        .order('email');

      if (error) throw error;
      setStaff(data || []);
    } catch (error) {
      console.error('Error fetching staff:', error);
    }
  };

  const assignChefToTable = async (tableId: string, chefId: string | null) => {
    try {
      const { error } = await supabase
        .from('tables')
        .update({ assigned_chef_id: chefId === 'unassigned' ? null : chefId })
        .eq('id', tableId);

      if (error) throw error;

      setTables(prev => prev.map(table => 
        table.id === tableId 
          ? { ...table, assigned_chef_id: chefId === 'unassigned' ? undefined : chefId }
          : table
      ));

      toast({
        title: 'Success',
        description: chefId === 'unassigned' ? 'Chef unassigned from table' : 'Chef assigned to table'
      });
    } catch (error) {
      console.error('Error assigning chef:', error);
      toast({
        title: 'Error',
        description: 'Failed to assign chef',
        variant: 'destructive'
      });
    }
  };

  const generateQRCode = async (tableId: string, tableLabel: string) => {
    try {
      const baseUrl = window.location.origin;
      const menuUrl = `${baseUrl}/menu/${profile?.cafe_id}/${tableId}`;
      const qrDataUrl = await QRCode.toDataURL(menuUrl, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });

      // Update table with QR URL
      const { error } = await supabase
        .from('tables')
        .update({ qr_url: qrDataUrl })
        .eq('id', tableId);

      if (error) throw error;

      // Update local state
      setTables(prev => prev.map(table => 
        table.id === tableId 
          ? { ...table, qr_url: qrDataUrl }
          : table
      ));

      toast({
        title: 'Success',
        description: 'QR code generated successfully'
      });
    } catch (error) {
      console.error('Error generating QR code:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate QR code',
        variant: 'destructive'
      });
    }
  };

  const addTable = async () => {
    if (!newTableLabel.trim() || !profile?.cafe_id) return;

    try {
      const { data, error } = await supabase
        .from('tables')
        .insert({
          label: newTableLabel.trim(),
          cafe_id: profile.cafe_id,
          is_active: true
        })
        .select()
        .single();

      if (error) throw error;

      setTables(prev => [...prev, data]);
      setNewTableLabel('');
      setShowAddForm(false);
      
      // Generate QR code for the new table
      await generateQRCode(data.id, data.label);

      toast({
        title: 'Success',
        description: 'Table added successfully'
      });
    } catch (error) {
      console.error('Error adding table:', error);
      toast({
        title: 'Error',
        description: 'Failed to add table',
        variant: 'destructive'
      });
    }
  };

  const toggleTableStatus = async (tableId: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('tables')
        .update({ is_active: isActive })
        .eq('id', tableId);

      if (error) throw error;

      setTables(prev => prev.map(table => 
        table.id === tableId 
          ? { ...table, is_active: isActive }
          : table
      ));

      toast({
        title: 'Success',
        description: `Table ${isActive ? 'activated' : 'deactivated'}`
      });
    } catch (error) {
      console.error('Error updating table status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update table status',
        variant: 'destructive'
      });
    }
  };

  const downloadQRCode = (qrUrl: string, tableLabel: string) => {
    const link = document.createElement('a');
    link.download = `table-${tableLabel}-qr.png`;
    link.href = qrUrl;
    link.click();
  };

  const deleteTable = async (tableId: string, tableLabel: string) => {
    if (!confirm(`Are you sure you want to delete "${tableLabel}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('tables')
        .delete()
        .eq('id', tableId);

      if (error) throw error;

      setTables(prev => prev.filter(table => table.id !== tableId));

      toast({
        title: 'Success',
        description: 'Table deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting table:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete table',
        variant: 'destructive'
      });
    }
  };

  useEffect(() => {
    fetchTables();
    fetchStaff();
  }, [profile?.cafe_id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Table Management</CardTitle>
            <CardDescription>
              Manage your tables and generate QR codes for customer orders
            </CardDescription>
          </div>
          <Dialog open={showAddForm} onOpenChange={setShowAddForm}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Table
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Table</DialogTitle>
                <DialogDescription>
                  Create a new table with a unique QR code
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="table-label">Table Label</Label>
                  <Input
                    id="table-label"
                    placeholder="e.g., Table 1, A1, Window Seat"
                    value={newTableLabel}
                    onChange={(e) => setNewTableLabel(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={addTable} disabled={!newTableLabel.trim()}>
                    Add Table
                  </Button>
                  <Button variant="outline" onClick={() => setShowAddForm(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {tables.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground mb-4">No tables added yet</p>
            <Button onClick={() => setShowAddForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Table
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {tables.map((table) => (
              <Card key={table.id} className="relative">
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg">{table.label}</CardTitle>
                    <Badge variant={table.is_active ? 'default' : 'secondary'}>
                      {table.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {table.qr_url ? (
                    <div className="text-center">
                      <img 
                        src={table.qr_url} 
                        alt={`QR Code for ${table.label}`}
                        className="w-24 h-24 sm:w-32 sm:h-32 mx-auto border rounded"
                      />
                      <div className="grid grid-cols-2 gap-2 mt-3">
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="w-full"
                          onClick={() => downloadQRCode(table.qr_url!, table.label)}
                        >
                          <Download className="h-4 w-4 mr-1.5" />
                          Download
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="w-full"
                          onClick={() => generateQRCode(table.id, table.label)}
                        >
                          <RefreshCw className="h-4 w-4 mr-1.5" />
                          Regen
                        </Button>
                        <TableHistoryDialog tableId={table.id} tableLabel={table.label} />
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button size="sm" variant="outline" className="w-full">
                              <Eye className="h-4 w-4 mr-1.5" />
                              Preview
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-md">
                            <DialogHeader>
                              <DialogTitle>{table.label} QR Code</DialogTitle>
                              <DialogDescription>
                                Customers can scan this QR code to view the menu and place orders
                              </DialogDescription>
                            </DialogHeader>
                            <div className="text-center">
                              <img 
                                src={table.qr_url} 
                                alt={`QR Code for ${table.label}`}
                                className="w-64 h-64 mx-auto border rounded"
                              />
                              <p className="text-sm text-muted-foreground mt-4 break-all">
                                Menu URL: {`${window.location.origin}/menu/${profile?.cafe_id}/${table.id}`}
                              </p>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <p className="text-sm text-muted-foreground mb-2">No QR code generated</p>
                      <Button 
                        size="sm"
                        onClick={() => generateQRCode(table.id, table.label)}
                      >
                        Generate QR Code
                      </Button>
                    </div>
                  )}
                  
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor={`chef-${table.id}`} className="text-sm mb-2 block">
                        Assigned Chef
                      </Label>
                      <Select
                        value={table.assigned_chef_id || 'unassigned'}
                        onValueChange={(value) => assignChefToTable(table.id, value)}
                      >
                        <SelectTrigger id={`chef-${table.id}`}>
                          <SelectValue placeholder="Select chef" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unassigned">No Chef Assigned</SelectItem>
                          {staff.map((member) => (
                            <SelectItem key={member.id} value={member.id}>
                              {member.email}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <Label htmlFor={`active-${table.id}`} className="text-sm">
                        Table Active
                      </Label>
                      <Switch
                        id={`active-${table.id}`}
                        checked={table.is_active}
                        onCheckedChange={(checked) => toggleTableStatus(table.id, checked)}
                      />
                    </div>
                  </div>
                  
                  <div className="flex justify-end pt-2">
                    <Button
                      size="sm"
                      variant="destructive"
                      className="text-xs"
                      onClick={() => deleteTable(table.id, table.label)}
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      <span className="hidden sm:inline">Delete Table</span>
                      <span className="sm:hidden">Delete</span>
                    </Button>
                  </div>
                  
                  <p className="text-xs text-muted-foreground">
                    Created: {new Date(table.created_at).toLocaleDateString()}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}