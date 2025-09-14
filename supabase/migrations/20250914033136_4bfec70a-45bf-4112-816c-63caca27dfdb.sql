-- Add payment settings to cafes table
ALTER TABLE public.cafes 
ADD COLUMN require_online_payment boolean DEFAULT false,
ADD COLUMN allow_payment_choice boolean DEFAULT true;

-- Add comment for clarity
COMMENT ON COLUMN public.cafes.require_online_payment IS 'When true, customers must pay online during ordering';
COMMENT ON COLUMN public.cafes.allow_payment_choice IS 'When true, customers can choose between online/offline payment';