import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';
import { ImageIcon, Upload } from 'lucide-react';

interface MenuSettings {
  title: string;
  logo_url?: string;
}

export default function MenuSettings() {
  const { profile } = useAuth();
  const [settings, setSettings] = useState<MenuSettings>({
    title: '',
    logo_url: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchMenuSettings();
  }, [profile?.cafe_id]);

  const fetchMenuSettings = async () => {
    if (!profile?.cafe_id) return;

    try {
      const { data, error } = await supabase
        .from('menus')
        .select('title, logo_url')
        .eq('cafe_id', profile.cafe_id)
        .eq('is_active', true)
        .single();

      if (error) {
        // If no menu exists, create default one
        if (error.code === 'PGRST116') {
          await createDefaultMenu();
          return;
        }
        throw error;
      }

      setSettings({
        title: data.title || '',
        logo_url: data.logo_url || ''
      });
    } catch (error) {
      console.error('Error fetching menu settings:', error);
      toast({
        title: 'Error',
        description: 'Failed to load menu settings',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const createDefaultMenu = async () => {
    if (!profile?.cafe_id) return;

    try {
      const { data, error } = await supabase
        .from('menus')
        .insert({
          title: 'Main Menu',
          cafe_id: profile.cafe_id,
          is_active: true
        })
        .select()
        .single();

      if (error) throw error;

      setSettings({
        title: data.title || '',
        logo_url: data.logo_url || ''
      });

      toast({
        title: 'Success',
        description: 'Default menu created!'
      });
    } catch (error) {
      console.error('Error creating menu:', error);
      toast({
        title: 'Error',
        description: 'Failed to create menu',
        variant: 'destructive'
      });
    }
  };

  const saveSettings = async () => {
    if (!profile?.cafe_id) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('menus')
        .update({
          title: settings.title,
          logo_url: settings.logo_url
        })
        .eq('cafe_id', profile.cafe_id)
        .eq('is_active', true);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Menu settings updated successfully'
      });
    } catch (error) {
      console.error('Error saving menu settings:', error);
      toast({
        title: 'Error',
        description: 'Failed to save menu settings',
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
      {/* Menu Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <ImageIcon className="h-5 w-5" />
            Menu Settings
          </CardTitle>
          <CardDescription>
            Customize your menu appearance and branding
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="menu-title">Menu Title</Label>
            <Input
              id="menu-title"
              value={settings.title}
              onChange={(e) => setSettings(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Enter menu title (e.g., Main Menu, Dinner Menu)"
              className="text-base"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="menu-logo">Menu Logo URL</Label>
            <Input
              id="menu-logo"
              value={settings.logo_url || ''}
              onChange={(e) => setSettings(prev => ({ ...prev, logo_url: e.target.value }))}
              placeholder="Enter menu logo image URL"
              className="text-base"
            />
            <p className="text-xs sm:text-sm text-muted-foreground">
              💡 This logo will appear on your public menu page along with your cafe logo
            </p>
          </div>

          {/* Logo Preview */}
          {settings.logo_url && (
            <div className="space-y-2">
              <Label>Logo Preview</Label>
              <div className="flex justify-center sm:justify-start">
                <div className="relative w-32 h-32 sm:w-40 sm:h-40 border-2 border-dashed border-primary/30 rounded-lg overflow-hidden">
                  <img 
                    src={settings.logo_url} 
                    alt="Menu Logo Preview"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      e.currentTarget.nextElementSibling?.classList.remove('hidden');
                    }}
                  />
                  <div className="hidden absolute inset-0 flex items-center justify-center bg-muted text-muted-foreground">
                    <div className="text-center">
                      <Upload className="h-8 w-8 mx-auto mb-2" />
                      <p className="text-sm">Invalid URL</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-center sm:justify-end">
        <Button 
          onClick={saveSettings} 
          disabled={saving || !settings.title.trim()}
          className="w-full sm:w-auto min-w-[120px] text-base"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>
    </div>
  );
}