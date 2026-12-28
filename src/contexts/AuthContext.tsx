import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase, isGuestUser } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';
import { analytics } from '@/utils/analytics';

const POSTHOG_API_KEY = import.meta.env.VITE_POSTHOG_API_KEY;
const POSTHOG_SCRIPT_SRC = 'https://us.i.posthog.com/static/array.js';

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
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);

      // Identify user in PostHog when they sign in and show conversations widget
      if (session?.user) {
        analytics.identify(
          session.user.id,
          {
            email: session.user.email,
            name: session.user.user_metadata?.name,
          }
        );

        // Load PostHog script if not already loaded
        if (!window.posthog && POSTHOG_API_KEY) {
          const script = document.createElement('script');
          script.src = POSTHOG_SCRIPT_SRC;
          script.async = true;
          script.crossOrigin = 'anonymous';
          script.onload = () => {
            console.log('PostHog script loaded');
          };
          script.onerror = () => {
            console.error('Failed to load PostHog script');
          };
          document.head.appendChild(script);
        }

        // Delay showing conversations to ensure PostHog is fully loaded
        setTimeout(() => analytics.showConversations(), 500);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    // Reset PostHog user identification and hide conversations widget on logout
    analytics.reset();
    analytics.hideConversations();
  };

  return (
    <AuthContext.Provider value={{ user, loading, isGuest: isGuestUser(user), signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
