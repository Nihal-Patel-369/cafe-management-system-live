-- Add customer login requirement setting to cafes table
ALTER TABLE public.cafes 
ADD COLUMN customer_login_required boolean DEFAULT false;

COMMENT ON COLUMN public.cafes.customer_login_required IS 'Whether customer login/signup is required for placing orders';