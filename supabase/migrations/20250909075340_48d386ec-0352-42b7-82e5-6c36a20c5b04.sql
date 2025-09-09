-- Update the correct email to be super admin
UPDATE profiles 
SET role = 'super_admin' 
WHERE email = 'nihalpatel167@gmail.com';

-- Make sure only nihalpatel167@gmail.com is super admin, others should be cafe_owner
UPDATE profiles 
SET role = 'cafe_owner' 
WHERE email != 'nihalpatel167@gmail.com' AND role = 'super_admin';