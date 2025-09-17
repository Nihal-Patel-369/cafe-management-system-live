-- Add column to control revenue visibility on advertisement platform
ALTER TABLE public.cafes 
ADD COLUMN show_revenue_publicly boolean DEFAULT false;