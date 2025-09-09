import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface Profile {
  id: string;
  user_id: string;
  email: string;
  role: 'super_admin' | 'cafe_owner' | 'staff' | 'customer';
  cafe_id?: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  const fetchProfile = useCallback(async (userId: string, userEmail?: string) => {
    try {
      console.log('Fetching profile for user:', userId);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      
      if (error) {
        console.error('Profile fetch error:', error);
        setProfile(null);
        return;
      }
      
      // If no profile exists, create one
      if (!data && userEmail) {
        console.log('No profile found, creating new profile for:', userEmail);
        const { data: newProfile, error: createError } = await supabase
          .from('profiles')
          .insert({
            user_id: userId,
            email: userEmail,
            role: 'cafe_owner'
          })
          .select()
          .single();
          
        if (createError) {
          console.error('Error creating profile:', createError);
          setProfile(null);
          return;
        }
        
        console.log('Profile created successfully:', newProfile);
        setProfile(newProfile);
        return;
      }
      
      console.log('Profile fetched successfully:', data);
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    
    const initializeAuth = async () => {
      try {
        // Get initial session
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        
        if (!mounted) return;
        
        if (initialSession?.user) {
          console.log('Initial session found for user:', initialSession.user.id);
          setUser(initialSession.user);
          setSession(initialSession);
          await fetchProfile(initialSession.user.id, initialSession.user.email);
        } else {
          console.log('No initial session found');
          setUser(null);
          setSession(null);
          setProfile(null);
        }
        
        setLoading(false);
        setIsInitialized(true);
      } catch (error) {
        console.error('Error initializing auth:', error);
        setLoading(false);
        setIsInitialized(true);
      }
    };

    // Only set up listener after initialization
    const setupListener = () => {
      if (!isInitialized) return;
      
      console.log('Setting up auth listener');
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!mounted) return;
        
        console.log('Auth state change:', event);
        
        if (event === 'SIGNED_OUT' || !session) {
          setUser(null);
          setSession(null);
          setProfile(null);
          setLoading(false);
        } else if (event === 'SIGNED_IN' && session?.user) {
          setUser(session.user);
          setSession(session);
          await fetchProfile(session.user.id, session.user.email);
          setLoading(false);
        }
      });

      return () => subscription.unsubscribe();
    };

    // Initialize first, then setup listener
    initializeAuth().then(setupListener);

    return () => {
      mounted = false;
    };
  }, [isInitialized, fetchProfile]);

  const signUp = async (email: string, password: string) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl
      }
    });
    
    return { error };
  };

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    
    if (error) {
      setLoading(false);
    }
    
    return { error };
  };

  const signOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
  };

  const value = {
    user,
    session,
    profile,
    loading,
    signUp,
    signIn,
    signOut
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};