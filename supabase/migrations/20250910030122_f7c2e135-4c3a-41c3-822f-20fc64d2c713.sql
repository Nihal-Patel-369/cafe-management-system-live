-- Fix RLS policies for menus table to allow cafe owners to see their own menus
DROP POLICY IF EXISTS "Cafe owners and staff can view their cafe menus" ON public.menus;
DROP POLICY IF EXISTS "Anyone can view active menus" ON public.menus;
DROP POLICY IF EXISTS "Cafe owners and staff can manage their cafe menus" ON public.menus;

-- Create new policies that allow cafe owners to see and manage their own cafe menus
CREATE POLICY "Cafe owners and staff can view their cafe menus" ON public.menus
FOR SELECT
USING ((cafe_id = get_user_cafe_id(auth.uid())) AND (get_user_role(auth.uid()) = ANY (ARRAY['cafe_owner'::app_role, 'staff'::app_role])));

CREATE POLICY "Cafe owners and staff can manage their cafe menus" ON public.menus
FOR ALL
USING ((cafe_id = get_user_cafe_id(auth.uid())) AND (get_user_role(auth.uid()) = ANY (ARRAY['cafe_owner'::app_role, 'staff'::app_role])));

-- Also ensure public can view active menus for ordering
CREATE POLICY "Anyone can view active menus" ON public.menus
FOR SELECT
USING (is_active = true);