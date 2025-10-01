-- Add OTP-related fields to orders table
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS otp_code TEXT,
ADD COLUMN IF NOT EXISTS otp_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS otp_verified_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS is_otp_verified BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS otp_attempts INTEGER DEFAULT 0;

-- Add index for faster OTP lookups
CREATE INDEX IF NOT EXISTS idx_orders_otp_code ON public.orders(otp_code) WHERE otp_code IS NOT NULL;

-- Add check constraint for OTP attempts
ALTER TABLE public.orders
ADD CONSTRAINT check_otp_attempts CHECK (otp_attempts >= 0 AND otp_attempts <= 5);