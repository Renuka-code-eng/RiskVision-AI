import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseProjectId = import.meta.env.VITE_SUPABASE_PROJECT_ID || '';
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);
export const SUPABASE_PROJECT_ID = supabaseProjectId;
export const SUPABASE_URL = supabaseUrl;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export interface SupabaseConnectivityStatus {
  configured: boolean;
  reachable: boolean;
  projectId: string;
  url: string;
  error?: string;
}

/**
 * Verify frontend Supabase client configuration and Auth endpoint reachability.
 */
export async function checkSupabaseConnectivity(): Promise<SupabaseConnectivityStatus> {
  if (!supabase || !supabaseUrl) {
    return {
      configured: false,
      reachable: false,
      projectId: supabaseProjectId,
      url: supabaseUrl,
      error: 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY',
    };
  }

  try {
    const { error } = await supabase.auth.getSession();
    return {
      configured: true,
      reachable: !error,
      projectId: supabaseProjectId,
      url: supabaseUrl,
      error: error?.message,
    };
  } catch (err) {
    return {
      configured: true,
      reachable: false,
      projectId: supabaseProjectId,
      url: supabaseUrl,
      error: err instanceof Error ? err.message : 'Unable to reach Supabase',
    };
  }
}
