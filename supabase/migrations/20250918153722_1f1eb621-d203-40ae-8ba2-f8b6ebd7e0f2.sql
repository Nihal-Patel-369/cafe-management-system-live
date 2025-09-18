-- Add logo field to menus table for menu-specific logos
ALTER TABLE public.menus 
ADD COLUMN logo_url text;