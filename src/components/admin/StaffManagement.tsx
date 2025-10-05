import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { UserPlus } from 'lucide-react';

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

  useEffect(() => {
    fetchStaff();
  }, [profile?.cafe_id]);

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
              Manage your cafe staff and chefs
            </CardDescription>
          </div>
          <UserPlus className="h-5 w-5 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {staff.length === 0 ? (
            <p className="text-center py-4 text-muted-foreground">
              No staff members found. Add staff members to enable multi-chef mode.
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
