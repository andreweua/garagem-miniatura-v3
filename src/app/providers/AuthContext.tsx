import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { isCloudConfigured, supabase } from '../../core/cloud/supabaseClient';
import {
  deleteCloudAccountAndSignOut,
  syncWithCloud,
  type SyncReport
} from '../../core/cloud/syncService';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  syncing: boolean;
  isCloudConfigured: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  triggerSync: () => Promise<SyncReport>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(isCloudConfigured);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('Nuvem não configurada.');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  }, []);

  const signUpWithEmail = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('Nuvem não configurada.');
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) throw new Error(error.message);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) throw new Error('Nuvem não configurada.');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    });
    if (error) throw new Error(error.message);
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  const triggerSync = useCallback(async () => {
    if (!user) throw new Error('Faça login para sincronizar na nuvem.');
    setSyncing(true);
    try {
      return await syncWithCloud(user.id);
    } finally {
      setSyncing(false);
    }
  }, [user]);

  const deleteAccount = useCallback(async () => {
    setSyncing(true);
    try {
      await deleteCloudAccountAndSignOut();
      setUser(null);
    } finally {
      setSyncing(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        syncing,
        isCloudConfigured,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        signOut,
        triggerSync,
        deleteAccount
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}
