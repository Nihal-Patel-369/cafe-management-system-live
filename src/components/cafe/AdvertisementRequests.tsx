import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { CheckCircle, XCircle, Clock, DollarSign, Calendar, MessageSquare } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface AdvertisementRequest {
  id: string;
  advertisement_id: string;
  offered_amount: number;
  duration_days: number;
  status: 'pending' | 'accepted' | 'rejected' | 'active' | 'completed';
  cafe_response: string | null;
  created_at: string;
  advertisements: {
    business_name: string;
    business_contact: string;
    business_email: string;
    advertisement_content: string;
    budget_amount: number;
  };
}

export default function AdvertisementRequests() {
  const [requests, setRequests] = useState<AdvertisementRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [responding, setResponding] = useState<string | null>(null);
  const [response, setResponse] = useState('');
  const { toast } = useToast();
  const { user } = useAuth();

  const fetchRequests = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('advertisement_requests')
        .select(`
          *,
          advertisements (
            business_name,
            business_contact,
            business_email,
            advertisement_content,
            budget_amount
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRequests((data || []) as any);
    } catch (error) {
      console.error('Error fetching advertisement requests:', error);
      toast({
        title: 'Error',
        description: 'Failed to load advertisement requests.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [user]);

  const handleResponse = async (requestId: string, status: 'accepted' | 'rejected') => {
    setResponding(requestId);

    try {
      const { error } = await supabase
        .from('advertisement_requests')
        .update({
          status,
          cafe_response: response.trim() || null
        })
        .eq('id', requestId);

      if (error) throw error;

      toast({
        title: `Request ${status}!`,
        description: `You have ${status} the advertisement request.`
      });

      setResponse('');
      fetchRequests();
    } catch (error) {
      console.error('Error updating request:', error);
      toast({
        title: 'Error',
        description: 'Failed to update request.',
        variant: 'destructive'
      });
    } finally {
      setResponding(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="text-yellow-600 border-yellow-600"><Clock className="mr-1 h-3 w-3" />Pending</Badge>;
      case 'accepted':
        return <Badge variant="outline" className="text-green-600 border-green-600"><CheckCircle className="mr-1 h-3 w-3" />Accepted</Badge>;
      case 'rejected':
        return <Badge variant="outline" className="text-red-600 border-red-600"><XCircle className="mr-1 h-3 w-3" />Rejected</Badge>;
      case 'active':
        return <Badge variant="default"><CheckCircle className="mr-1 h-3 w-3" />Active</Badge>;
      case 'completed':
        return <Badge variant="secondary">Completed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Advertisement Requests</CardTitle>
          <CardDescription>No advertisement requests received yet</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-8">
            When businesses want to advertise in your cafe, their requests will appear here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Advertisement Requests</h2>
        <Badge variant="outline">
          {requests.filter(r => r.status === 'pending').length} Pending
        </Badge>
      </div>

      {requests.map((request) => (
        <Card key={request.id} className="relative">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{request.advertisements.business_name}</CardTitle>
              {getStatusBadge(request.status)}
            </div>
            <CardDescription>
              Received on {new Date(request.created_at).toLocaleDateString()}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <DollarSign className="h-4 w-4 text-green-600" />
                  <span className="font-medium">Offered Amount: ₹{request.offered_amount.toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  <span>Duration: {request.duration_days} days</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  <strong>Contact:</strong> {request.advertisements.business_contact}
                </div>
                <div className="text-sm text-muted-foreground">
                  <strong>Email:</strong> {request.advertisements.business_email}
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium">Advertisement Details</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  {request.advertisements.advertisement_content}
                </p>
              </div>
            </div>

            {request.cafe_response && (
              <div className="border-t pt-4">
                <Label className="text-sm font-medium flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Your Response
                </Label>
                <p className="text-sm text-muted-foreground mt-1">{request.cafe_response}</p>
              </div>
            )}

            {request.status === 'pending' && (
              <div className="border-t pt-4 space-y-4">
                <div>
                  <Label htmlFor={`response-${request.id}`}>Response Message (Optional)</Label>
                  <Textarea
                    id={`response-${request.id}`}
                    placeholder="Add a message for the business..."
                    value={response}
                    onChange={(e) => setResponse(e.target.value)}
                    rows={3}
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleResponse(request.id, 'accepted')}
                    disabled={responding === request.id}
                    className="flex-1"
                  >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    {responding === request.id ? 'Processing...' : 'Accept Request'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => handleResponse(request.id, 'rejected')}
                    disabled={responding === request.id}
                    className="flex-1"
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Reject
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}