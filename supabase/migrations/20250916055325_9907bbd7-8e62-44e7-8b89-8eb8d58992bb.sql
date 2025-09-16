-- Create a table for advertisement messages
CREATE TABLE public.advertisement_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  advertisement_id UUID NOT NULL REFERENCES public.advertisements(id) ON DELETE CASCADE,
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  offered_amount NUMERIC NOT NULL,
  duration_days INTEGER NOT NULL DEFAULT 30,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.advertisement_messages ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Anyone can create advertisement messages" 
ON public.advertisement_messages 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Cafe owners can view messages for their cafe" 
ON public.advertisement_messages 
FOR SELECT 
USING (cafe_id = get_user_cafe_id(auth.uid()));

CREATE POLICY "Super admins can manage all advertisement messages" 
ON public.advertisement_messages 
FOR ALL 
USING (get_user_role(auth.uid()) = 'super_admin'::app_role);

-- Create trigger for timestamps
CREATE TRIGGER update_advertisement_messages_updated_at
BEFORE UPDATE ON public.advertisement_messages
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();