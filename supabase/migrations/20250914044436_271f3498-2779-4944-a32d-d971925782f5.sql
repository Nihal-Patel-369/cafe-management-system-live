-- Create advertisements table for businesses wanting to advertise
CREATE TABLE public.advertisements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_name TEXT NOT NULL,
  business_contact TEXT NOT NULL,
  business_email TEXT NOT NULL,
  advertisement_content TEXT NOT NULL,
  budget_amount NUMERIC NOT NULL,
  target_cafes UUID[] DEFAULT ARRAY[]::UUID[],
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'active', 'completed')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create advertisement_requests table for cafe-specific requests
CREATE TABLE public.advertisement_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  advertisement_id UUID NOT NULL,
  cafe_id UUID NOT NULL,
  offered_amount NUMERIC NOT NULL,
  duration_days INTEGER NOT NULL DEFAULT 30,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'active', 'completed')),
  cafe_response TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.advertisements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advertisement_requests ENABLE ROW LEVEL SECURITY;

-- Policies for advertisements
CREATE POLICY "Anyone can view approved advertisements" 
ON public.advertisements 
FOR SELECT 
USING (status IN ('approved', 'active', 'completed'));

CREATE POLICY "Anyone can create advertisements" 
ON public.advertisements 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Super admins can manage all advertisements" 
ON public.advertisements 
FOR ALL 
USING (get_user_role(auth.uid()) = 'super_admin'::app_role);

-- Policies for advertisement_requests
CREATE POLICY "Cafe owners can view their advertisement requests" 
ON public.advertisement_requests 
FOR SELECT 
USING (cafe_id = get_user_cafe_id(auth.uid()));

CREATE POLICY "Cafe owners can update their advertisement requests" 
ON public.advertisement_requests 
FOR UPDATE 
USING (cafe_id = get_user_cafe_id(auth.uid()));

CREATE POLICY "Super admins can manage all advertisement requests" 
ON public.advertisement_requests 
FOR ALL 
USING (get_user_role(auth.uid()) = 'super_admin'::app_role);

-- Triggers for updated_at
CREATE TRIGGER update_advertisements_updated_at
BEFORE UPDATE ON public.advertisements
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_advertisement_requests_updated_at
BEFORE UPDATE ON public.advertisement_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();