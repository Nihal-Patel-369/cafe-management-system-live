import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { UserPlus, Loader2 } from 'lucide-react';

interface StaffMember {
  id: string;
  email: string;
  role: string;
  created_at: string;
}

export default function StaffManagement() {
  const { profile } = useAuth();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [cafeName, setCafeName] = useState('');
  
  const [formData, setFormData] = useState({
    staffName: '',
    staffId: '',
    password: ''
  });

  useEffect(() => {
    fetchStaff();
    fetchCafeName();
  }, [profile?.cafe_id]);

  const fetchCafeName = async () => {
    if (!profile?.cafe_id) return;
    
    try {
      const { data, error } = await supabase
        .from('cafes')
        .select('name')
        .eq('id', profile.cafe_id)
        .single();
      
      if (error) throw error;
      if (data) {
        setCafeName(data.name.toLowerCase().replace(/[^a-z0-9]/g, ''));
      }
    } catch (error) {
      console.error('Error fetching cafe name:', error);
    }
  };

  const fetchStaff = async () => {
    if (!profile?.cafe_id) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, role, created_at')
        .eq('cafe_id', profile.cafe_id)
        .eq('role', 'staff')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setStaff(data || []);
    } catch (error) {
      console.error('Error fetching staff:', error);
      toast({
        title: 'Error',
        description: 'Failed to load staff members',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.staffName || !formData.staffId || !formData.password) {
      toast({
        title: 'Error',
        description: 'Please fill all fields',
        variant: 'destructive'
      });
      return;
    }

    if (formData.password.length < 6) {
      toast({
        title: 'Error',
        description: 'Password must be at least 6 characters',
        variant: 'destructive'
      });
      return;
    }

    setCreating(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(
        `https://dqvkbtlooikvzrwsfjxp.supabase.co/functions/v1/create-staff`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token}`
          },
          body: JSON.stringify({
            staffName: formData.staffName,
            staffId: formData.staffId,
            password: formData.password
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create staff');
      }

      toast({
        title: 'Success',
        description: `Staff account created with email: ${result.email}`
      });

      setFormData({ staffName: '', staffId: '', password: '' });
      setIsDialogOpen(false);
      fetchStaff();
    } catch (error: any) {
      console.error('Error creating staff:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to create staff account',
        variant: 'destructive'
      });
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Staff/Chef Management</CardTitle>
            <CardDescription>
              Create and manage your cafe staff and chefs
            </CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <UserPlus className="h-4 w-4 mr-2" />
                Add Staff
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Staff Account</DialogTitle>
                <DialogDescription>
                  Email will be auto-generated as: staffid@{cafeName || 'cafename'}.narvedatech
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateStaff} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="staffName">Staff/Chef Name</Label>
                  <Input
                    id="staffName"
                    placeholder="John Doe"
                    value={formData.staffName}
                    onChange={(e) => setFormData({ ...formData, staffName: e.target.value })}
                    disabled={creating}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="staffId">Staff ID</Label>
                  <Input
                    id="staffId"
                    placeholder="jonedoe123"
                    value={formData.staffId}
                    onChange={(e) => setFormData({ ...formData, staffId: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '') })}
                    disabled={creating}
                  />
                  {formData.staffId && (
                    <p className="text-sm text-muted-foreground">
                      Email: {formData.staffId}@{cafeName || 'cafename'}.narvedatech
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Minimum 6 characters"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    disabled={creating}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={creating}>
                  {creating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create Staff Account'
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {staff.length === 0 ? (
            <p className="text-center py-4 text-muted-foreground">
              No staff members found. Click "Add Staff" to create staff accounts.
            </p>
          ) : (
            staff.map((member) => (
              <div key={member.id} className="flex items-center justify-between border rounded-lg p-4">
                <div>
                  <p className="font-medium">{member.email}</p>
                  <p className="text-sm text-muted-foreground">
                    Joined: {new Date(member.created_at).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant="secondary">Chef</Badge>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
