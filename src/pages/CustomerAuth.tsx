import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';

export default function CustomerAuth() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(true);
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const redirectTo = searchParams.get('redirect') || '/customer-orders';

  useEffect(() => {
    if (user) {
      navigate(redirectTo);
    }
  }, [user, navigate, redirectTo]);

  const handleSignUp = async () => {
    if (!email.trim() || !name.trim()) {
      toast({
        title: 'Required Fields',
        description: 'Please provide both email and name',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      // Generate a simple password for customer (they won't need it for future logins)
      const password = Math.random().toString(36).slice(-8);
      
      const { error: signUpError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            name: name.trim(),
            role: 'customer'
          },
          emailRedirectTo: `${window.location.origin}${redirectTo}`
        }
      });

      if (signUpError) {
        if (signUpError.message.includes('already registered')) {
          // If user exists, try to sign them in
          setIsSignUp(false);
          toast({
            title: 'Account exists',
            description: 'Please sign in with your email',
            variant: 'default'
          });
          return;
        }
        throw signUpError;
      }

      toast({
        title: 'Account Created!',
        description: 'You can now place orders and track them'
      });

    } catch (error: any) {
      console.error('Error signing up:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to create account',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async () => {
    if (!email.trim()) {
      toast({
        title: 'Email Required',
        description: 'Please provide your email',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      // For customers, we'll use magic link sign in (no password required)
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo: `${window.location.origin}${redirectTo}`
        }
      });

      if (error) throw error;

      toast({
        title: 'Check your email',
        description: 'We sent you a login link. Click it to sign in.',
      });

    } catch (error: any) {
      console.error('Error signing in:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to sign in',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle>
            {isSignUp ? 'Create Account' : 'Sign In'}
          </CardTitle>
          <CardDescription>
            {isSignUp 
              ? 'Create an account to track your orders'
              : 'Sign in to view your order history'
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              disabled={loading}
            />
          </div>

          {isSignUp && (
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                disabled={loading}
              />
            </div>
          )}

          <Button 
            onClick={isSignUp ? handleSignUp : handleSignIn}
            className="w-full"
            disabled={loading}
          >
            {loading ? 'Processing...' : (isSignUp ? 'Create Account' : 'Send Login Link')}
          </Button>

          <div className="text-center">
            <Button
              variant="link"
              onClick={() => setIsSignUp(!isSignUp)}
              disabled={loading}
            >
              {isSignUp 
                ? 'Already have an account? Sign in'
                : 'Need an account? Sign up'
              }
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}