import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';

interface CafeSettings {
  name: string;
  address: string;
  logo?: string;
  require_online_payment: boolean;
  allow_payment_choice: boolean;
  show_revenue_publicly: boolean;
  multi_chef_mode: boolean;
  generate_bill_on_order: boolean;
  customer_login_required: boolean;
  razorpay_key?: string;
  razorpay_secret?: string;
}

export default function CafeSettings() {
  const { profile } = useAuth();
  const [settings, setSettings] = useState<CafeSettings>({
    name: '',
    address: '',
    require_online_payment: false,
    allow_payment_choice: true,
    show_revenue_publicly: false,
    multi_chef_mode: false,
    generate_bill_on_order: true,
    customer_login_required: false,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchCafeSettings();
  }, [profile?.cafe_id]);

  const fetchCafeSettings = async () => {
    if (!profile?.cafe_id) return;

    try {
      const { data, error } = await supabase
        .from('cafes')
        .select('name, address, logo, require_online_payment, allow_payment_choice, show_revenue_publicly, multi_chef_mode, generate_bill_on_order, customer_login_required, razorpay_key, razorpay_secret')
        .eq('id', profile.cafe_id)
        .single();

      if (error) throw error;

      setSettings({
        name: data.name || '',
        address: data.address || '',
        logo: data.logo || '',
        require_online_payment: data.require_online_payment || false,
        allow_payment_choice: data.allow_payment_choice !== false, // Default to true
        show_revenue_publicly: data.show_revenue_publicly || false,
        multi_chef_mode: data.multi_chef_mode || false,
        generate_bill_on_order: data.generate_bill_on_order !== false, // Default to true
        customer_login_required: data.customer_login_required || false,
        razorpay_key: data.razorpay_key || '',
        razorpay_secret: data.razorpay_secret || '',
      });
    } catch (error) {
      console.error('Error fetching cafe settings:', error);
      toast({
        title: 'Error',
        description: 'Failed to load cafe settings',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    if (!profile?.cafe_id) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('cafes')
        .update({
          name: settings.name,
          address: settings.address,
          logo: settings.logo,
          require_online_payment: settings.require_online_payment,
          allow_payment_choice: settings.allow_payment_choice,
          show_revenue_publicly: settings.show_revenue_publicly,
          multi_chef_mode: settings.multi_chef_mode,
          generate_bill_on_order: settings.generate_bill_on_order,
          customer_login_required: settings.customer_login_required,
          razorpay_key: settings.razorpay_key,
          razorpay_secret: settings.razorpay_secret,
        })
        .eq('id', profile.cafe_id);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Cafe settings updated successfully'
      });
    } catch (error) {
      console.error('Error saving cafe settings:', error);
      toast({
        title: 'Error',
        description: 'Failed to save cafe settings',
        variant: 'destructive'
      });
    } finally {
      setSaving(false);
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
    <div className="space-y-6">
      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
          <CardDescription>
            Update your cafe's basic details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Cafe Name</Label>
            <Input
              id="name"
              value={settings.name}
              onChange={(e) => setSettings(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Enter cafe name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Textarea
              id="address"
              value={settings.address}
              onChange={(e) => setSettings(prev => ({ ...prev, address: e.target.value }))}
              placeholder="Enter cafe address"
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="logo">Logo URL (Optional)</Label>
            <Input
              id="logo"
              value={settings.logo || ''}
              onChange={(e) => setSettings(prev => ({ ...prev, logo: e.target.value }))}
              placeholder="Enter logo image URL"
            />
          </div>
        </CardContent>
      </Card>

      {/* Multi-Chef Mode Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Multi-Chef Mode</CardTitle>
          <CardDescription>
            Enable order assignment to specific chefs/staff members
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between space-x-2">
            <div className="space-y-1">
              <Label htmlFor="multi-chef-mode">Enable Multi-Chef Mode</Label>
              <p className="text-sm text-muted-foreground">
                Allow assigning orders to specific staff members. Staff will only see orders assigned to them.
              </p>
            </div>
            <Switch
              id="multi-chef-mode"
              checked={settings.multi_chef_mode}
              onCheckedChange={(checked) => 
                setSettings(prev => ({ ...prev, multi_chef_mode: checked }))
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Advertisement Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Advertisement Platform Settings</CardTitle>
          <CardDescription>
            Control how your cafe appears on the advertisement platform
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between space-x-2">
            <div className="space-y-1">
              <Label htmlFor="show-revenue">Show Revenue Publicly</Label>
              <p className="text-sm text-muted-foreground">
                Display your cafe's revenue data on the advertisement platform for potential advertisers
              </p>
            </div>
            <Switch
              id="show-revenue"
              checked={settings.show_revenue_publicly}
              onCheckedChange={(checked) => 
                setSettings(prev => ({ ...prev, show_revenue_publicly: checked }))
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Order Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Order Settings</CardTitle>
          <CardDescription>
            Configure order and billing preferences
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between space-x-2">
            <div className="space-y-1">
              <Label htmlFor="generate-bill">Generate Bill on Order</Label>
              <p className="text-sm text-muted-foreground">
                Automatically generate and download bill on customer's phone when order is placed
              </p>
            </div>
            <Switch
              id="generate-bill"
              checked={settings.generate_bill_on_order}
              onCheckedChange={(checked) => 
                setSettings(prev => ({ ...prev, generate_bill_on_order: checked }))
              }
            />
          </div>
          <div className="flex items-center justify-between space-x-2">
            <div className="space-y-1">
              <Label htmlFor="customer-login">Require Customer Login</Label>
              <p className="text-sm text-muted-foreground">
                Make customers sign in before placing orders (helps track orders and build customer base)
              </p>
            </div>
            <Switch
              id="customer-login"
              checked={settings.customer_login_required}
              onCheckedChange={(checked) => 
                setSettings(prev => ({ ...prev, customer_login_required: checked }))
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Payment Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Settings</CardTitle>
          <CardDescription>
            Configure how customers can pay for their orders
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between space-x-2">
            <div className="space-y-1">
              <Label htmlFor="require-online">Require Online Payment</Label>
              <p className="text-sm text-muted-foreground">
                When enabled, customers must pay online during ordering
              </p>
            </div>
            <Switch
              id="require-online"
              checked={settings.require_online_payment}
              onCheckedChange={(checked) => 
                setSettings(prev => ({ 
                  ...prev, 
                  require_online_payment: checked,
                  // If requiring online payment, disable payment choice
                  allow_payment_choice: checked ? false : prev.allow_payment_choice
                }))
              }
            />
          </div>

          {!settings.require_online_payment && (
            <div className="flex items-center justify-between space-x-2">
              <div className="space-y-1">
                <Label htmlFor="allow-choice">Allow Payment Choice</Label>
                <p className="text-sm text-muted-foreground">
                  Let customers choose between online or cash payment
                </p>
              </div>
              <Switch
                id="allow-choice"
                checked={settings.allow_payment_choice}
                onCheckedChange={(checked) => 
                  setSettings(prev => ({ ...prev, allow_payment_choice: checked }))
                }
              />
            </div>
          )}

          <div className="pt-4 border-t">
            <h4 className="text-sm font-medium mb-4">Razorpay Configuration (For Online Payments)</h4>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="razorpay-key">Razorpay Key ID</Label>
                <Input
                  id="razorpay-key"
                  value={settings.razorpay_key || ''}
                  onChange={(e) => setSettings(prev => ({ ...prev, razorpay_key: e.target.value }))}
                  placeholder="Enter your Razorpay Key ID"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="razorpay-secret">Razorpay Secret Key</Label>
                <Input
                  id="razorpay-secret"
                  type="password"
                  value={settings.razorpay_secret || ''}
                  onChange={(e) => setSettings(prev => ({ ...prev, razorpay_secret: e.target.value }))}
                  placeholder="Enter your Razorpay Secret Key"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Get your Razorpay keys from your Razorpay dashboard
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button 
          onClick={saveSettings} 
          disabled={saving}
          className="min-w-[120px]"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>
    </div>
  );
}