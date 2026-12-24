import type { SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

let client: Promise<SupabaseClient> | null = null;

/**
 * The Supabase library is only needed to sign in and save changes, so it is
 * downloaded on first use. Visitors reading the log never load it.
 */
export function getSupabase(): Promise<SupabaseClient> {
  client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url, anonKey));
  return client;
}

/** Whether a previous sign-in left a session here, checked without loading the library. */
export function hasStoredSession(): boolean {
  try {
    return Object.keys(localStorage).some((key) => /^sb-.+-auth-token/.test(key));
  } catch {
    return false;
  }
}

/** Public read, straight from the REST endpoint. */
export async function readTable<T>(query: string): Promise<T[]> {
  const res = await fetch(`${url}/rest/v1/${query}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
  });
  if (!res.ok) throw new Error(`Could not load the collection (${res.status})`);
  return res.json();
}
