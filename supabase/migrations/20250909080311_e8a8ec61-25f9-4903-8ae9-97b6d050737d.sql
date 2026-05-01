-- Create profile for the existing user who is stuck in loading
INSERT INTO profiles (user_id, email, role) 
VALUES ('ded0084d-2733-43c2-9845-b9a3e8bfd641', 'bisel51771@cspaus.com', 'cafe_owner')
ON CONFLICT (user_id) DO NOTHING;




