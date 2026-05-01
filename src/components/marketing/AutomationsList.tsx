import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Trash2, Edit } from 'lucide-react';

export default function AutomationsList({ cafeId }: { cafeId: string }) {
  const { toast } = useToast();
  const [automations, setAutomations] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    trigger_type: 'DAYS_AFTER_ORDER',
    trigger_value: 7,
    template_id: '',
    condition_item_id: 'any',
    suggested_item_id: 'none'
  });

  useEffect(() => {
    fetchData();
  }, [cafeId]);

  const fetchData = async () => {
    try {
      const [automationsRes, templatesRes, menuItemsRes] = await Promise.all([
        supabase.from('automations').select('*, whatsapp_templates(name)').eq('cafe_id', cafeId).order('created_at', { ascending: false }),
        supabase.from('whatsapp_templates').select('*').or(`cafe_id.eq.${cafeId},cafe_id.is.null`),
        supabase.from('menu_items').select('id, name').eq('cafe_id', cafeId)
      ]);

      if (automationsRes.error) throw automationsRes.error;
      if (templatesRes.error) throw templatesRes.error;
      if (menuItemsRes.error) throw menuItemsRes.error;

      setAutomations(automationsRes.data || []);
      setTemplates(templatesRes.data || []);
      setMenuItems(menuItemsRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({ title: 'Error', description: 'Failed to load automations.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!formData.name) {
      toast({ title: 'Validation Error', description: 'Please provide a name.', variant: 'destructive' });
      return;
    }
    if (!formData.template_id) {
      toast({ title: 'Validation Error', description: 'Please select a message template.', variant: 'destructive' });
      return;
    }

    try {
      const { data, error } = await supabase
        .from('automations')
        .insert([{
          cafe_id: cafeId,
          name: formData.name,
          trigger_type: formData.trigger_type,
          trigger_value: formData.trigger_value,
          template_id: formData.template_id,
          condition_item_id: formData.condition_item_id === 'any' ? null : formData.condition_item_id,
          suggested_item_id: formData.suggested_item_id === 'none' ? null : formData.suggested_item_id,
          is_active: true
        }])
        .select('*, whatsapp_templates(name)')
        .single();

      if (error) throw error;
      
      setAutomations([data, ...automations]);
      setIsDialogOpen(false);
      toast({ title: 'Success', description: 'Automation created successfully.' });
      
      // Reset form
      setFormData({ name: '', trigger_type: 'DAYS_AFTER_ORDER', trigger_value: 7, template_id: '', condition_item_id: 'any', suggested_item_id: 'none' });
    } catch (error) {
      console.error('Error creating automation:', error);
      toast({ title: 'Error', description: 'Failed to create automation.', variant: 'destructive' });
    }
  };

  const toggleStatus = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('automations')
        .update({ is_active: !currentStatus })
        .eq('id', id);

      if (error) throw error;
      
      setAutomations(automations.map(a => a.id === id ? { ...a, is_active: !currentStatus } : a));
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update status.', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from('automations').delete().eq('id', id);
      if (error) throw error;
      setAutomations(automations.filter(a => a.id !== id));
      toast({ title: 'Success', description: 'Automation deleted.' });
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete automation.', variant: 'destructive' });
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Customer Automations</CardTitle>
          <CardDescription>
            Automatically send WhatsApp messages based on customer behavior.
          </CardDescription>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2"><Plus className="h-4 w-4" /> New Automation</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Automation</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Automation Name</Label>
                <Input 
                  placeholder="e.g. 7-Day Follow Up" 
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>Trigger Condition</Label>
                <Select 
                  value={formData.trigger_type} 
                  onValueChange={(v) => setFormData({...formData, trigger_type: v})}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DAYS_AFTER_ORDER">Days after last order</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Days</Label>
                <Input 
                  type="number" 
                  min={1} 
                  value={formData.trigger_value}
                  onChange={(e) => setFormData({...formData, trigger_value: parseInt(e.target.value)})}
                />
              </div>
              <div className="space-y-2">
                <Label>If Customer Ordered (Optional)</Label>
                <Select 
                  value={formData.condition_item_id} 
                  onValueChange={(v) => setFormData({...formData, condition_item_id: v})}
                >
                  <SelectTrigger><SelectValue placeholder="Any Item" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any Item</SelectItem>
                    {menuItems.map(item => (
                      <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Item to Suggest (Optional)</Label>
                <Select 
                  value={formData.suggested_item_id} 
                  onValueChange={(v) => setFormData({...formData, suggested_item_id: v})}
                >
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {menuItems.map(item => (
                      <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">This item will be merged into the {'{new_item}'} template variable.</p>
              </div>
              <div className="space-y-2">
                <Label>Message Template</Label>
                <Select 
                  value={formData.template_id} 
                  onValueChange={(v) => setFormData({...formData, template_id: v})}
                >
                  <SelectTrigger><SelectValue placeholder="Select template" /></SelectTrigger>
                  <SelectContent>
                    {templates.map(t => (
                      <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full" onClick={handleCreate}>Create Automation</Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-4 text-muted-foreground">Loading...</div>
        ) : automations.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
            No automations set up yet. Create your first one to boost customer retention!
          </div>
        ) : (
          <div className="space-y-4">
            {automations.map((auto) => (
              <div key={auto.id} className="flex items-center justify-between p-4 border rounded-lg bg-card">
                <div>
                  <h4 className="font-semibold text-lg">{auto.name}</h4>
                  <div className="text-sm text-muted-foreground mt-1 flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">Trigger: {auto.trigger_value} days after order</Badge>
                    {auto.condition_item_id && (
                      <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full border border-amber-200">
                        If ordered: {menuItems.find(i => i.id === auto.condition_item_id)?.name || 'Item'}
                      </span>
                    )}
                    {auto.suggested_item_id && (
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full border border-green-200">
                        Suggest: {menuItems.find(i => i.id === auto.suggested_item_id)?.name || 'Item'}
                      </span>
                    )}
                    <span className="text-xs border-l pl-2 ml-1 border-gray-300">Template: {auto.whatsapp_templates?.name || 'Unknown'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{auto.is_active ? 'Active' : 'Paused'}</span>
                    <Switch 
                      checked={auto.is_active} 
                      onCheckedChange={() => toggleStatus(auto.id, auto.is_active)} 
                    />
                  </div>
                  <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => handleDelete(auto.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
