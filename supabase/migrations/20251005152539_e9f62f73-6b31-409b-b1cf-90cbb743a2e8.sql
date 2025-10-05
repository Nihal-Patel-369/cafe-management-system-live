-- Add multi-chef mode support to cafes table
ALTER TABLE public.cafes 
ADD COLUMN multi_chef_mode boolean DEFAULT false;

-- Add assigned chef tracking to orders table
ALTER TABLE public.orders 
ADD COLUMN assigned_chef_id uuid REFERENCES public.profiles(id);

-- Create index for faster chef assignment queries
CREATE INDEX idx_orders_assigned_chef ON public.orders(assigned_chef_id);

-- Update RLS policy for staff to see only their assigned orders in multi-chef mode
DROP POLICY IF EXISTS "Cafe owners and staff can view their cafe orders" ON public.orders;

CREATE POLICY "Cafe owners and staff can view their cafe orders"
ON public.orders
FOR SELECT
USING (
  (cafe_id = get_user_cafe_id(auth.uid())) 
  AND 
  (
    get_user_role(auth.uid()) = 'cafe_owner'::app_role
    OR
    (
      get_user_role(auth.uid()) = 'staff'::app_role
      AND
      (
        assigned_chef_id = (SELECT id FROM public.profiles WHERE user_id = auth.uid())
        OR
        assigned_chef_id IS NULL
        OR
        NOT EXISTS (SELECT 1 FROM public.cafes WHERE id = cafe_id AND multi_chef_mode = true)
      )
    )
  )
);