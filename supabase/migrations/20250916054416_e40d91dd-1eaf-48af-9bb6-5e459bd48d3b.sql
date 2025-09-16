-- Add foreign key relationship between advertisement_requests and advertisements
ALTER TABLE public.advertisement_requests 
ADD CONSTRAINT fk_advertisement_requests_advertisement_id 
FOREIGN KEY (advertisement_id) REFERENCES public.advertisements(id) ON DELETE CASCADE;