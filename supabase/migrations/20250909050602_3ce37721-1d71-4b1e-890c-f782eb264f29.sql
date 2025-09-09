-- Update patelnihal167@gmail.com to super_admin role
UPDATE profiles 
SET role = 'super_admin'::app_role 
WHERE email = 'patelnihal167@gmail.com';

-- Update RLS policies to allow anonymous customer access

-- Allow anyone to view active menus (anonymous access)
DROP POLICY IF EXISTS "Anyone can view active menus" ON public.menus;
CREATE POLICY "Anyone can view active menus" 
ON public.menus 
FOR SELECT 
USING (is_active = true);

-- Allow anyone to view available menu items (anonymous access)
DROP POLICY IF EXISTS "Anyone can view available menu items" ON public.menu_items;
CREATE POLICY "Anyone can view available menu items" 
ON public.menu_items 
FOR SELECT 
USING (available = true);

-- Allow anyone to view active tables (for QR code scanning)
DROP POLICY IF EXISTS "Anyone can view active tables" ON public.tables;
CREATE POLICY "Anyone can view active tables" 
ON public.tables 
FOR SELECT 
USING (is_active = true);

-- Allow anyone to create orders (anonymous ordering)
DROP POLICY IF EXISTS "Anyone can create orders" ON public.orders;
CREATE POLICY "Anyone can create orders" 
ON public.orders 
FOR INSERT 
WITH CHECK (true);