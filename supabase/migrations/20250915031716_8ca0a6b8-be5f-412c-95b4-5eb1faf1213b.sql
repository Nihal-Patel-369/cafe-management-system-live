-- Enable realtime for orders table (skip publication as it's already added)
ALTER TABLE public.orders REPLICA IDENTITY FULL;

-- Add customer role to app_role enum
ALTER TYPE public.app_role ADD VALUE 'customer';

-- Add customer_id column to orders table to link orders to customer accounts
ALTER TABLE public.orders ADD COLUMN customer_id uuid REFERENCES public.profiles(user_id);

-- Update orders RLS policies to allow customers to view their own orders
CREATE POLICY "Customers can view their own orders" 
ON public.orders 
FOR SELECT 
USING (customer_id = auth.uid());

-- Create order tracking policy for customers
CREATE POLICY "Customers can create orders" 
ON public.orders 
FOR INSERT 
WITH CHECK (customer_id = auth.uid() OR customer_id IS NULL);


-- Error: Failed to run sql query: ERROR: 42710: enum label "customer" already exists