import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

export default function WhatsAppSettings({ cafeId }: { cafeId: string }) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    waba_id: '',
    phone_number_id: '',
    access_token: ''
  });

  useEffect(() => {
    fetchSettings();
  }, [cafeId]);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('whatsapp_settings')
        .select('*')
        .eq('cafe_id', cafeId)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setFormData({
          waba_id: data.waba_id || '',
          phone_number_id: data.phone_number_id || '',
          access_token: data.access_token || ''
        });
      }
    } catch (error) {
      console.error('Error fetching WhatsApp settings:', error);
      toast({
        title: 'Error',
        description: 'Failed to load WhatsApp settings.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('whatsapp_settings')
        .upsert({
          cafe_id: cafeId,
          waba_id: formData.waba_id,
          phone_number_id: formData.phone_number_id,
          access_token: formData.access_token,
          updated_at: new Date().toISOString()
        }, { onConflict: 'cafe_id' });

      if (error) throw error;
      
      toast({
        title: 'Success',
        description: 'WhatsApp settings saved successfully.',
      });
    } catch (error) {
      console.error('Error saving WhatsApp settings:', error);
      toast({
        title: 'Error',
        description: 'Failed to save WhatsApp settings.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div>Loading settings...</div>;

  return (
    <Card>
      <CardHeader>
        <CardTitle>WhatsApp Business API (WABA) Settings</CardTitle>
        <CardDescription>
          Connect your Meta WhatsApp Business account to enable automations and bulk messages.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="waba_id">WhatsApp Business Account ID</Label>
          <Input 
            id="waba_id" 
            value={formData.waba_id} 
            onChange={(e) => setFormData({ ...formData, waba_id: e.target.value })}
            placeholder="e.g. 123456789012345" 
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="phone_number_id">Phone Number ID</Label>
          <Input 
            id="phone_number_id" 
            value={formData.phone_number_id} 
            onChange={(e) => setFormData({ ...formData, phone_number_id: e.target.value })}
            placeholder="e.g. 102345678901234" 
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="access_token">System User Access Token</Label>
          <Input 
            id="access_token" 
            type="password"
            value={formData.access_token} 
            onChange={(e) => setFormData({ ...formData, access_token: e.target.value })}
            placeholder="EAAG..." 
          />
          <p className="text-xs text-muted-foreground mt-1">
            Generate a permanent access token from your Meta App Dashboard.
          </p>
        </div>

        <Button onClick={handleSave} disabled={saving} className="mt-4">
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
          Save Settings
        </Button>
      </CardContent>
    </Card>
  );
}
