import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  status?: string;
}

interface ItemStatusManagerProps {
  orderId: string;
  items: OrderItem[];
  onUpdate: () => void;
}

const itemStatuses = [
  { value: 'pending', label: 'Pending' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'ready', label: 'Ready' },
  { value: 'served', label: 'Served' },
];

const statusColors = {
  pending: 'bg-gray-400',
  preparing: 'bg-yellow-500',
  ready: 'bg-green-500',
  served: 'bg-blue-500',
};

export default function ItemStatusManager({ orderId, items, onUpdate }: ItemStatusManagerProps) {
  const [updating, setUpdating] = useState(false);

  const updateItemStatus = async (itemId: string, newStatus: string) => {
    setUpdating(true);
    try {
      // Fetch current order
      const { data: order, error: fetchError } = await supabase
        .from('orders')
        .select('items')
        .eq('id', orderId)
        .single();

      if (fetchError) throw fetchError;

      // Update the specific item's status
      const currentItems = order.items as unknown as OrderItem[];
      const updatedItems = currentItems.map((item: OrderItem) => 
        item.id === itemId ? { ...item, status: newStatus } : item
      );

      // Check if all items are served
      const allServed = updatedItems.every((item: OrderItem) => 
        (item.status || 'pending') === 'served'
      );

      // Update order with new items and possibly status
      const updateData: any = { items: updatedItems };
      if (allServed) {
        updateData.status = 'delivered';
      }

      const { error: updateError } = await supabase
        .from('orders')
        .update(updateData)
        .eq('id', orderId);

      if (updateError) throw updateError;

      toast({
        title: 'Item Status Updated',
        description: `Status changed to ${newStatus}${allServed ? '. Order marked as delivered.' : ''}`,
      });

      onUpdate();
    } catch (error) {
      console.error('Error updating item status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update item status',
        variant: 'destructive'
      });
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-3">
      <h4 className="font-medium text-sm">Item Status:</h4>
      {items.map((item, idx) => {
        const currentStatus = item.status || 'pending';
        return (
          <div key={idx} className="flex items-center justify-between gap-3 p-2 border rounded">
            <div className="flex-1">
              <span className="font-medium text-sm">{item.name}</span>
              <span className="text-muted-foreground text-sm"> x {item.quantity}</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge className={`${statusColors[currentStatus as keyof typeof statusColors]} text-white text-xs`}>
                {currentStatus}
              </Badge>
              <Select
                value={currentStatus}
                onValueChange={(value) => updateItemStatus(item.id, value)}
                disabled={updating}
              >
                <SelectTrigger className="w-[130px] h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {itemStatuses.map((status) => (
                    <SelectItem key={status.value} value={status.value}>
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        );
      })}
    </div>
  );
}
