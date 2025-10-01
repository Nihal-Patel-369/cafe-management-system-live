-- Add OTP enabled field to cafes table
ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS otp_enabled BOOLEAN DEFAULT false;

-- Add comment to explain the field
COMMENT ON COLUMN public.cafes.otp_enabled IS 'Enable/disable OTP verification for orders at this cafe';