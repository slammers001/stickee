import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase, isGuestUser, isVerifiedUser } from '@/lib/supabase';
import { hidePostHogSupportWidget, updatePostHogUser } from '@/utils/posthog';
import type { User } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isGuest: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isGuest: false,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    hidePostHogSupportWidget();
    let active = true;
    let authEventReceived = false;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      authEventReceived = true;
      const nextUser = session?.user ?? null;
      if (!isVerifiedUser(nextUser)) hidePostHogSupportWidget();
      setUser(nextUser);
      setLoading(false);
    });

    void supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (!active || authEventReceived) return;
      if (error) {
        console.error('Unable to restore the Supabase session:', error);
        setUser(null);
      } else {
        setUser(session?.user ?? null);
      }
      setLoading(false);
    }).catch((error: unknown) => {
      if (!active || authEventReceived) return;
      console.error('Unable to restore the Supabase session:', error);
      setUser(null);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (loading) {
      hidePostHogSupportWidget();
      return;
    }
    void updatePostHogUser(user);
  }, [loading, user]);

  const signOut = async () => {
    hidePostHogSupportWidget();
    const { error } = await supabase.auth.signOut();
    if (error) {
      const { data: { user: restoredUser }, error: restoreError } = await supabase.auth.getUser();
      if (restoreError) {
        console.error('Unable to restore the user after sign-out failed:', restoreError);
        void updatePostHogUser(user);
      } else {
        setUser(restoredUser);
      }
      throw error;
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, isGuest: isGuestUser(user), signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
