import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import WhatsAppSettings from './WhatsAppSettings';
import AutomationsList from './AutomationsList';
import BulkCampaigns from './BulkCampaigns';

interface MarketingDashboardProps {
  cafeId: string;
}

export default function MarketingDashboard({ cafeId }: MarketingDashboardProps) {
  const [activeTab, setActiveTab] = useState('automations');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Automations & Marketing</h2>
        <p className="text-muted-foreground">
          Increase footfall and engage your customers with automated WhatsApp messages.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="automations">Automations</TabsTrigger>
          <TabsTrigger value="campaigns">Bulk Messages</TabsTrigger>
          <TabsTrigger value="settings">WhatsApp Settings</TabsTrigger>
        </TabsList>
        
        <TabsContent value="automations" className="space-y-4">
          <AutomationsList cafeId={cafeId} />
        </TabsContent>
        
        <TabsContent value="campaigns" className="space-y-4">
          <BulkCampaigns cafeId={cafeId} />
        </TabsContent>
        
        <TabsContent value="settings" className="space-y-4">
          <WhatsAppSettings cafeId={cafeId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
