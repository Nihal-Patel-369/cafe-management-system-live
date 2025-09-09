-- Create enum types for roles and order statuses
CREATE TYPE public.app_role AS ENUM ('super_admin', 'cafe_owner', 'staff', 'customer');
CREATE TYPE public.order_status AS ENUM ('received', 'preparing', 'ready', 'served');
CREATE TYPE public.payment_status AS ENUM ('pending', 'completed', 'failed', 'refunded');

-- Create cafes table
CREATE TABLE public.cafes (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    logo TEXT,
    address TEXT,
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    razorpay_key TEXT,
    razorpay_secret TEXT,
    is_active BOOLEAN DEFAULT true,
    subscription_plan TEXT DEFAULT 'basic',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create profiles table for user management
CREATE TABLE public.profiles (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
    email TEXT NOT NULL,
    role app_role NOT NULL DEFAULT 'customer',
    cafe_id UUID REFERENCES public.cafes(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create menus table
CREATE TABLE public.menus (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    cafe_id UUID REFERENCES public.cafes(id) ON DELETE CASCADE NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create menu_items table
CREATE TABLE public.menu_items (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    image TEXT,
    available BOOLEAN DEFAULT true,
    menu_id UUID REFERENCES public.menus(id) ON DELETE CASCADE NOT NULL,
    cafe_id UUID REFERENCES public.cafes(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create tables table
CREATE TABLE public.tables (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    label TEXT NOT NULL,
    cafe_id UUID REFERENCES public.cafes(id) ON DELETE CASCADE NOT NULL,
    qr_url TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create orders table
CREATE TABLE public.orders (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    items JSONB NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status order_status NOT NULL DEFAULT 'received',
    payment_status payment_status NOT NULL DEFAULT 'pending',
    payment_id TEXT,
    customer_name TEXT,
    customer_phone TEXT,
    cafe_id UUID REFERENCES public.cafes(id) ON DELETE CASCADE NOT NULL,
    table_id UUID REFERENCES public.tables(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.cafes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Create function to get user role
CREATE OR REPLACE FUNCTION public.get_user_role(user_id UUID)
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role FROM public.profiles WHERE profiles.user_id = $1;
$$;

-- Create function to get user cafe_id
CREATE OR REPLACE FUNCTION public.get_user_cafe_id(user_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT cafe_id FROM public.profiles WHERE profiles.user_id = $1;
$$;

-- RLS Policies for cafes
CREATE POLICY "Super admins can manage all cafes" ON public.cafes
    FOR ALL USING (public.get_user_role(auth.uid()) = 'super_admin');

CREATE POLICY "Cafe owners can view their cafe" ON public.cafes
    FOR SELECT USING (owner_id = auth.uid() OR public.get_user_cafe_id(auth.uid()) = id);

CREATE POLICY "Cafe owners can update their cafe" ON public.cafes
    FOR UPDATE USING (owner_id = auth.uid());

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile" ON public.profiles
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update their own profile" ON public.profiles
    FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Super admins can manage all profiles" ON public.profiles
    FOR ALL USING (public.get_user_role(auth.uid()) = 'super_admin');

CREATE POLICY "Cafe owners can manage staff in their cafe" ON public.profiles
    FOR ALL USING (
        public.get_user_role(auth.uid()) = 'cafe_owner' 
        AND cafe_id = public.get_user_cafe_id(auth.uid())
    );

-- RLS Policies for menus
CREATE POLICY "Anyone can view active menus" ON public.menus
    FOR SELECT USING (is_active = true);

CREATE POLICY "Cafe owners and staff can manage their cafe menus" ON public.menus
    FOR ALL USING (
        cafe_id = public.get_user_cafe_id(auth.uid()) 
        AND public.get_user_role(auth.uid()) IN ('cafe_owner', 'staff')
    );

-- RLS Policies for menu_items
CREATE POLICY "Anyone can view available menu items" ON public.menu_items
    FOR SELECT USING (available = true);

CREATE POLICY "Cafe owners and staff can manage their cafe menu items" ON public.menu_items
    FOR ALL USING (
        cafe_id = public.get_user_cafe_id(auth.uid()) 
        AND public.get_user_role(auth.uid()) IN ('cafe_owner', 'staff')
    );

-- RLS Policies for tables
CREATE POLICY "Anyone can view active tables" ON public.tables
    FOR SELECT USING (is_active = true);

CREATE POLICY "Cafe owners and staff can manage their cafe tables" ON public.tables
    FOR ALL USING (
        cafe_id = public.get_user_cafe_id(auth.uid()) 
        AND public.get_user_role(auth.uid()) IN ('cafe_owner', 'staff')
    );

-- RLS Policies for orders
CREATE POLICY "Cafe owners and staff can manage their cafe orders" ON public.orders
    FOR ALL USING (
        cafe_id = public.get_user_cafe_id(auth.uid()) 
        AND public.get_user_role(auth.uid()) IN ('cafe_owner', 'staff')
    );

CREATE POLICY "Anyone can create orders" ON public.orders
    FOR INSERT WITH CHECK (true);

-- Create function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (user_id, email, role)
    VALUES (
        NEW.id, 
        NEW.email,
        'customer'::app_role
    );
    RETURN NEW;
END;
$$;

-- Create trigger for new user profile creation
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_cafes_updated_at
    BEFORE UPDATE ON public.cafes
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_menus_updated_at
    BEFORE UPDATE ON public.menus
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_menu_items_updated_at
    BEFORE UPDATE ON public.menu_items
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tables_updated_at
    BEFORE UPDATE ON public.tables
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
    BEFORE UPDATE ON public.orders
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for orders table
ALTER TABLE public.orders REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;