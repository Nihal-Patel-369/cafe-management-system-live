-- Create trigger to automatically create profiles when users sign up
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create missing profile for existing user
INSERT INTO public.profiles (user_id, email, role)
VALUES (
    'ded0084d-2733-43c2-9845-b9a3e8bfd641'::uuid, 
    'bisel51771@cspaus.com',
    'cafe_owner'::app_role
)
ON CONFLICT (user_id) DO NOTHING;

