'use client';

import { useCallback, useEffect, useState } from 'react';
import { getSupabase, hasStoredSession } from '@/lib/supabaseClient';

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL || '';

/** Convenience check for the interface only; database policies do the enforcing. */
export function useAdmin() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!hasStoredSession()) return;
    getSupabase()
      .then((supabase) => supabase.auth.getUser())
      .then(({ data }) => setIsAdmin(!!data.user?.email && data.user.email === ADMIN_EMAIL))
      .catch(() => {});
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!ADMIN_EMAIL || email !== ADMIN_EMAIL) throw new Error('Only the owner of this log can sign in.');
    const supabase = await getSupabase();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    setIsAdmin(true);
  }, []);

  const signOut = useCallback(async () => {
    const supabase = await getSupabase();
    await supabase.auth.signOut();
    setIsAdmin(false);
  }, []);

  return { isAdmin, signIn, signOut };
}
