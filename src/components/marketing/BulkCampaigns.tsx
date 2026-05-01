import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Send, Users, CalendarClock, MessageSquareText } from 'lucide-react';

export default function BulkCampaigns({ cafeId }: { cafeId: string }) {
  const { toast } = useToast();
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    template_id: '',
    target_audience: 'ALL_CUSTOMERS'
  });

  useEffect(() => {
    fetchData();
  }, [cafeId]);

  const fetchData = async () => {
    try {
      const [campaignsRes, templatesRes] = await Promise.all([
        supabase.from('campaigns').select('*, whatsapp_templates(name)').eq('cafe_id', cafeId).order('created_at', { ascending: false }),
        supabase.from('whatsapp_templates').select('*').or(`cafe_id.eq.${cafeId},cafe_id.is.null`)
      ]);

      if (campaignsRes.error) throw campaignsRes.error;
      if (templatesRes.error) throw templatesRes.error;

      setCampaigns(campaignsRes.data || []);
      setTemplates(templatesRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({ title: 'Error', description: 'Failed to load campaigns.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      const { data, error } = await supabase
        .from('campaigns')
        .insert([{
          cafe_id: cafeId,
          name: formData.name,
          template_id: formData.template_id,
          target_audience: formData.target_audience,
          status: 'SCHEDULED', // Auto-schedule for now
          scheduled_at: new Date().toISOString()
        }])
        .select('*, whatsapp_templates(name)')
        .single();

      if (error) throw error;
      
      setCampaigns([data, ...campaigns]);
      setIsDialogOpen(false);
      toast({ title: 'Campaign Scheduled', description: 'Your bulk message campaign has been scheduled.' });
      
      // Reset form
      setFormData({ name: '', template_id: '', target_audience: 'ALL_CUSTOMERS' });
    } catch (error) {
      console.error('Error creating campaign:', error);
      toast({ title: 'Error', description: 'Failed to create campaign.', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-full">
              <MessageSquareText className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Pre-built Templates</p>
              <h4 className="text-2xl font-bold">{templates.length}</h4>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Bulk Messaging Campaigns</CardTitle>
            <CardDescription>
              Send announcements, offers, or event invites to multiple customers at once.
            </CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2"><Send className="h-4 w-4" /> New Campaign</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Bulk Campaign</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Campaign Name</Label>
                  <Input 
                    placeholder="e.g. Diwali Weekend Promo" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Target Audience</Label>
                  <Select 
                    value={formData.target_audience} 
                    onValueChange={(v) => setFormData({...formData, target_audience: v})}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL_CUSTOMERS">All Past Customers</SelectItem>
                      <SelectItem value="RECENT_CUSTOMERS">Customers from last 30 days</SelectItem>
                      <SelectItem value="LAPSED_CUSTOMERS">Haven't ordered in 60+ days</SelectItem>
                    </SelectContent>
                  </Select>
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
                
                {formData.template_id && (
                  <div className="p-3 bg-muted rounded-md text-sm italic">
                    Preview: {templates.find(t => t.id === formData.template_id)?.content}
                  </div>
                )}
                
                <Button className="w-full gap-2" onClick={handleCreate}>
                  <CalendarClock className="h-4 w-4" /> Schedule Campaign
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-4 text-muted-foreground">Loading...</div>
          ) : campaigns.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
              No campaigns yet. Send your first broadcast to increase weekend footfall!
            </div>
          ) : (
            <div className="space-y-4">
              {campaigns.map((camp) => (
                <div key={camp.id} className="flex items-center justify-between p-4 border rounded-lg bg-card">
                  <div>
                    <h4 className="font-semibold text-lg">{camp.name}</h4>
                    <div className="text-sm text-muted-foreground mt-1 flex flex-wrap gap-3">
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" /> Audience: {camp.target_audience.replace('_', ' ').toLowerCase()}</span>
                      <span className="text-xs">•</span>
                      <span>Template: {camp.whatsapp_templates?.name || 'Unknown'}</span>
                      <span className="text-xs">•</span>
                      <span>Scheduled: {new Date(camp.scheduled_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div>
                    <Badge variant={camp.status === 'SCHEDULED' ? 'default' : camp.status === 'COMPLETED' ? 'secondary' : 'outline'}>
                      {camp.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
