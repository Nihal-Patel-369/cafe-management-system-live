import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface OtpVerificationDialogProps {
  open: boolean;
  orderId: string;
  customerPhone: string;
  onVerified: () => void;
  onCancel: () => void;
}

export default function OtpVerificationDialog({
  open,
  orderId,
  customerPhone,
  onVerified,
  onCancel
}: OtpVerificationDialogProps) {
  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    if (!open) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [open]);

  const generateOtp = () => {
    // Generate 6-digit OTP
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  const sendOtp = async () => {
    const newOtp = generateOtp();
    
    try {
      const { error } = await supabase
        .from('orders')
        .update({
          otp_code: newOtp,
          otp_sent_at: new Date().toISOString(),
          otp_attempts: 0
        })
        .eq('id', orderId);

      if (error) throw error;

      // In a real app, send SMS here via edge function
      console.log('OTP for testing:', newOtp);
      
      toast({
        title: 'OTP Sent',
        description: `Verification code sent to ${customerPhone}. For testing: ${newOtp}`
      });

      setTimeLeft(300);
      setCanResend(false);
    } catch (error) {
      console.error('Error sending OTP:', error);
      toast({
        title: 'Error',
        description: 'Failed to send OTP',
        variant: 'destructive'
      });
    }
  };

  const verifyOtp = async () => {
    if (otp.length !== 6) {
      toast({
        title: 'Invalid OTP',
        description: 'Please enter a 6-digit code',
        variant: 'destructive'
      });
      return;
    }

    setVerifying(true);

    try {
      // Fetch the order to check OTP
      const { data: order, error: fetchError } = await supabase
        .from('orders')
        .select('otp_code, otp_attempts, otp_sent_at')
        .eq('id', orderId)
        .single();

      if (fetchError) throw fetchError;

      // Check if OTP has expired (5 minutes)
      const sentAt = new Date(order.otp_sent_at);
      const now = new Date();
      const diffMinutes = (now.getTime() - sentAt.getTime()) / 1000 / 60;

      if (diffMinutes > 5) {
        toast({
          title: 'OTP Expired',
          description: 'Please request a new OTP',
          variant: 'destructive'
        });
        setCanResend(true);
        return;
      }

      // Check attempts
      if (order.otp_attempts >= 3) {
        toast({
          title: 'Too Many Attempts',
          description: 'Maximum verification attempts exceeded',
          variant: 'destructive'
        });
        onCancel();
        return;
      }

      // Verify OTP
      if (otp === order.otp_code) {
        const { error: updateError } = await supabase
          .from('orders')
          .update({
            is_otp_verified: true,
            otp_verified_at: new Date().toISOString()
          })
          .eq('id', orderId);

        if (updateError) throw updateError;

        toast({
          title: 'Verified!',
          description: 'Your order has been confirmed'
        });

        onVerified();
      } else {
        // Increment attempts
        const { error: attemptsError } = await supabase
          .from('orders')
          .update({
            otp_attempts: order.otp_attempts + 1
          })
          .eq('id', orderId);

        if (attemptsError) throw attemptsError;

        toast({
          title: 'Invalid OTP',
          description: `Incorrect code. ${2 - order.otp_attempts} attempts remaining`,
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error('Error verifying OTP:', error);
      toast({
        title: 'Error',
        description: 'Failed to verify OTP',
        variant: 'destructive'
      });
    } finally {
      setVerifying(false);
      setOtp('');
    }
  };

  useEffect(() => {
    if (open && orderId) {
      sendOtp();
    }
  }, [open, orderId]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Verify Your Order</DialogTitle>
          <DialogDescription>
            Enter the 6-digit code sent to {customerPhone}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="flex justify-center">
            <InputOTP
              maxLength={6}
              value={otp}
              onChange={setOtp}
              disabled={verifying}
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
          </div>

          {timeLeft > 0 && (
            <p className="text-center text-sm text-muted-foreground">
              Code expires in {formatTime(timeLeft)}
            </p>
          )}

          <div className="flex flex-col gap-2">
            <Button
              onClick={verifyOtp}
              disabled={verifying || otp.length !== 6}
              className="w-full"
            >
              {verifying ? 'Verifying...' : 'Verify & Confirm Order'}
            </Button>

            <Button
              variant="outline"
              onClick={sendOtp}
              disabled={!canResend && timeLeft > 0}
              className="w-full"
            >
              {canResend || timeLeft === 0 ? 'Resend Code' : `Resend in ${formatTime(timeLeft)}`}
            </Button>

            <Button
              variant="ghost"
              onClick={onCancel}
              className="w-full"
            >
              Cancel Order
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
