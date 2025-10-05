-- Add assigned_chef_id column to tables
ALTER TABLE public.tables 
ADD COLUMN assigned_chef_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Add index for better performance
CREATE INDEX idx_tables_assigned_chef ON public.tables(assigned_chef_id);

COMMENT ON COLUMN public.tables.assigned_chef_id IS 'The chef/staff assigned to handle orders from this table';