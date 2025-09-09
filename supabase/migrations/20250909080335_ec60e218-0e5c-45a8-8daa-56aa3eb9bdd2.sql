-- Remove foreign key constraint that's causing issues with auth.users table
-- Supabase manages auth.users internally and we shouldn't reference it directly
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_user_id_fkey;

-- Now create the profile for the stuck user
INSERT INTO profiles (user_id, email, role) 
VALUES ('ded0084d-2733-43c2-9845-b9a3e8bfd641', 'bisel51771@cspaus.com', 'cafe_owner')
ON CONFLICT (user_id) DO NOTHING;