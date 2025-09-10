-- Add INSERT policy for cafe owners to create their cafe
CREATE POLICY "Cafe owners can create their cafe" ON public.cafes
FOR INSERT 
WITH CHECK (owner_id = auth.uid());