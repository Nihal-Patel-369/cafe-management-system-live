-- Allow public access to basic cafe info for the Public Menu
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'cafes' AND policyname = 'Anyone can view active cafes'
  ) THEN
    CREATE POLICY "Anyone can view active cafes"
    ON public.cafes
    FOR SELECT
    USING (is_active = true);
  END IF;
END$$;