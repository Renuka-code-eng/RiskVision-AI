import * as React from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/api/supabase';
import { apiPost } from '@/api/client';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ emailConfirmationRequired: boolean }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [user, setUser] = React.useState<User | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(isSupabaseConfigured);

  React.useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setUser(data.session?.user ?? null);
      setIsLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setIsLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = React.useCallback(async (email: string, password: string) => {
    if (!supabase) {
      throw new Error('Supabase client is not configured in environment.');
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw new Error(error.message);
    }
    setSession(data.session);
    setUser(data.user);
  }, []);

  const signUp = React.useCallback(
    async (email: string, password: string, fullName: string) => {
      if (!supabase) {
        throw new Error('Supabase client is not configured in environment.');
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
        },
      });
      if (error) {
        throw new Error(error.message);
      }
      if (data.session) {
        setSession(data.session);
        setUser(data.user);
      }
      return { emailConfirmationRequired: !data.session };
    },
    []
  );

  const signOut = React.useCallback(async () => {
    try {
      if (session?.access_token) {
        await apiPost('/auth/logout', {}).catch(() => undefined);
      }
    } finally {
      if (supabase) {
        await supabase.auth.signOut();
      }
      setSession(null);
      setUser(null);
    }
  }, [session?.access_token]);

  const requestPasswordReset = React.useCallback(async (email: string) => {
    if (!supabase) {
      throw new Error('Supabase client is not configured in environment.');
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) {
      throw new Error(error.message);
    }
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      accessToken: session?.access_token ?? null,
      isAuthenticated: Boolean(user && session),
      isLoading,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
    }),
    [user, session, isLoading, signIn, signUp, signOut, requestPasswordReset]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
