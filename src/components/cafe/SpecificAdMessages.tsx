import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { MessageSquare, DollarSign, Calendar, Mail, Phone, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface AdMessage {
  id: string;
  advertisement_id: string;
  cafe_id: string;
  message: string;
  offered_amount: number;
  duration_days: number;
  created_at: string;
  advertisements: {
    business_name: string;
    business_contact: string;
    business_email: string;
    advertisement_content: string;
  };
}

export default function SpecificAdMessages() {
  const [messages, setMessages] = useState<AdMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [responding, setResponding] = useState<string | null>(null);
  const [response, setResponse] = useState('');
  const { toast } = useToast();
  const { user } = useAuth();

  const fetchMessages = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('advertisement_messages')
        .select(`
          *,
          advertisements (
            business_name,
            business_contact,
            business_email,
            advertisement_content
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMessages((data || []) as any);
    } catch (error) {
      console.error('Error fetching advertisement messages:', error);
      toast({
        title: 'Error',
        description: 'Failed to load advertisement messages.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, [user]);

  const handleResponse = async (messageId: string, action: 'accept' | 'reject') => {
    setResponding(messageId);

    try {
      // Create advertisement request
      const message = messages.find(m => m.id === messageId);
      if (!message) return;

      const { error } = await supabase
        .from('advertisement_requests')
        .insert({
          advertisement_id: message.advertisement_id,
          cafe_id: message.cafe_id,
          offered_amount: message.offered_amount,
          duration_days: message.duration_days,
          status: action === 'accept' ? 'accepted' : 'rejected',
          cafe_response: response.trim() || null
        });

      if (error) throw error;

      toast({
        title: `Request ${action}ed!`,
        description: `You have ${action}ed the advertisement request from ${message.advertisements.business_name}.`
      });

      setResponse('');
      fetchMessages();
    } catch (error) {
      console.error('Error responding to message:', error);
      toast({
        title: 'Error',
        description: 'Failed to respond to message.',
        variant: 'destructive'
      });
    } finally {
      setResponding(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-48" />
        ))}
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Direct Advertisement Messages</CardTitle>
          <CardDescription>Messages from businesses wanting to advertise specifically in your cafe</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-8">
            No direct advertisement messages received yet.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Direct Advertisement Messages</h2>
        <Badge variant="outline">
          {messages.length} Messages
        </Badge>
      </div>

      {messages.map((message) => (
        <Card key={message.id} className="relative">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{message.advertisements.business_name}</CardTitle>
              <Badge variant="outline" className="text-green-600 border-green-600">
                <MessageSquare className="mr-1 h-3 w-3" />
                Direct Message
              </Badge>
            </div>
            <CardDescription>
              Received on {new Date(message.created_at).toLocaleDateString()}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <DollarSign className="h-4 w-4 text-green-600" />
                  <span className="font-medium">Offered Amount: ₹{message.offered_amount.toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  <span>Duration: {message.duration_days} days</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Phone className="h-4 w-4" />
                  <span>{message.advertisements.business_contact}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span>{message.advertisements.business_email}</span>
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium">Message for Your Cafe</Label>
                <p className="text-sm text-muted-foreground mt-1 bg-muted/50 p-3 rounded">
                  {message.message}
                </p>
              </div>
            </div>

            <div className="border-t pt-4 space-y-4">
              <div>
                <Label htmlFor={`response-${message.id}`}>Your Response (Optional)</Label>
                <Textarea
                  id={`response-${message.id}`}
                  placeholder="Add a message for the business..."
                  value={response}
                  onChange={(e) => setResponse(e.target.value)}
                  rows={3}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => handleResponse(message.id, 'accept')}
                  disabled={responding === message.id}
                  className="flex-1"
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  {responding === message.id ? 'Processing...' : 'Accept Request'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleResponse(message.id, 'reject')}
                  disabled={responding === message.id}
                  className="flex-1"
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  Reject
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}