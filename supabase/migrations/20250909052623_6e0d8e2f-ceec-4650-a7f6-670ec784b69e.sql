-- Create storage bucket for menu item images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('menu-images', 'menu-images', true, 52428800, ARRAY['image/jpeg', 'image/png', 'image/webp']);

-- Create RLS policies for menu images
CREATE POLICY "Anyone can view menu images" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'menu-images');

CREATE POLICY "Cafe owners can upload menu images" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'menu-images' AND 
  (storage.foldername(name))[1] = get_user_cafe_id(auth.uid())::text
);

CREATE POLICY "Cafe owners can update their menu images" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'menu-images' AND 
  (storage.foldername(name))[1] = get_user_cafe_id(auth.uid())::text
);

CREATE POLICY "Cafe owners can delete their menu images" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'menu-images' AND 
  (storage.foldername(name))[1] = get_user_cafe_id(auth.uid())::text
);