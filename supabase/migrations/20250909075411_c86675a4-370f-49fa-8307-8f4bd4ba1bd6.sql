-- Set the existing user patelnihal167@gmail.com as super admin since nihalpatel167@gmail.com doesn't exist yet
UPDATE profiles 
SET role = 'super_admin' 
WHERE email = 'patelnihal167@gmail.com';