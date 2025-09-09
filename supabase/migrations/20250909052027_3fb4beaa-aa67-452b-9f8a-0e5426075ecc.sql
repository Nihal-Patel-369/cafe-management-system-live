-- Update the handle_new_user function to assign cafe_owner role by default
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
    INSERT INTO public.profiles (user_id, email, role)
    VALUES (
        NEW.id, 
        NEW.email,
        'cafe_owner'::app_role
    );
    RETURN NEW;
END;
$$;

-- Update the default value for role column in profiles table
ALTER TABLE public.profiles 
ALTER COLUMN role SET DEFAULT 'cafe_owner'::app_role;