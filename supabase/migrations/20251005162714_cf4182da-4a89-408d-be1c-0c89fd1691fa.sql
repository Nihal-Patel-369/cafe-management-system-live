-- Update handle_new_user function to support customer role from metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
    user_role app_role;
    user_name text;
BEGIN
    -- Get role from metadata, default to cafe_owner if not specified
    user_role := COALESCE(
        (NEW.raw_user_meta_data->>'role')::app_role,
        'cafe_owner'::app_role
    );
    
    -- Get name from metadata if available
    user_name := NEW.raw_user_meta_data->>'name';
    
    INSERT INTO public.profiles (user_id, email, role)
    VALUES (
        NEW.id, 
        NEW.email,
        user_role
    );
    RETURN NEW;
END;
$function$;