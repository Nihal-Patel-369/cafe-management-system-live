import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/hooks/use-toast';

interface CreateCafeFormProps {
  onCafeCreated: () => void;
}

export default function CreateCafeForm({ onCafeCreated }: CreateCafeFormProps) {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    address: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Create cafe
      const { data: cafeData, error: cafeError } = await supabase
        .from('cafes')
        .insert({
          name: formData.name,
          address: formData.address,
          owner_id: profile?.user_id
        })
        .select()
        .single();

      if (cafeError) throw cafeError;

      // Update user profile with cafe_id
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ cafe_id: cafeData.id })
        .eq('user_id', profile?.user_id);

      if (profileError) throw profileError;

      toast({
        title: 'Success',
        description: 'Cafe created successfully!'
      });

      onCafeCreated();
    } catch (error) {
      console.error('Error creating cafe:', error);
      toast({
        title: 'Error',
        description: 'Failed to create cafe',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Create Your Cafe</CardTitle>
        <CardDescription>
          Set up your cafe to start managing orders and menus
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Cafe Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter cafe name"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Input
              id="address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Enter cafe address"
              required
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Creating...' : 'Create Cafe'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}