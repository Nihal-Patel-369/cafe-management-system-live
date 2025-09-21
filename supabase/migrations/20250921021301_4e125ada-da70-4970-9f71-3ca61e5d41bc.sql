-- Adjust orders RLS to allow public inserts while keeping owner/staff management

-- Drop restrictive ALL policy that may block anonymous inserts
DROP POLICY IF EXISTS "Cafe owners and staff can manage their cafe orders" ON public.orders;

-- Re-create granular policies without affecting INSERTs
CREATE POLICY "Cafe owners and staff can view their cafe orders"
ON public.orders
FOR SELECT
USING ((cafe_id = get_user_cafe_id(auth.uid())) AND (get_user_role(auth.uid()) = ANY (ARRAY['cafe_owner'::app_role, 'staff'::app_role])));

CREATE POLICY "Cafe owners and staff can update their cafe orders"
ON public.orders
FOR UPDATE
USING ((cafe_id = get_user_cafe_id(auth.uid())) AND (get_user_role(auth.uid()) = ANY (ARRAY['cafe_owner'::app_role, 'staff'::app_role])));

CREATE POLICY "Cafe owners and staff can delete their cafe orders"
ON public.orders
FOR DELETE
USING ((cafe_id = get_user_cafe_id(auth.uid())) AND (get_user_role(auth.uid()) = ANY (ARRAY['cafe_owner'::app_role, 'staff'::app_role])));
