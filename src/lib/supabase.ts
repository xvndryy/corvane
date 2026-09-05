import { createClient, SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;
let cachedConfig: { supabaseUrl?: string; supabaseAnonKey?: string } | null = null;

/**
 * Fetch Supabase configuration from backend /api/auth/supabase/config
 * or from import.meta.env
 */
export async function getSupabaseConfig(): Promise<{ configured: boolean; supabaseUrl: string; supabaseAnonKey: string }> {
  // Check client env first
  const metaEnv = (import.meta as any).env || {};
  const envUrl = (metaEnv.VITE_SUPABASE_URL as string) || '';
  const envKey = (metaEnv.VITE_SUPABASE_ANON_KEY as string) || (metaEnv.VITE_SUPABASE_KEY as string) || '';

  if (envUrl && envKey) {
    cachedConfig = { supabaseUrl: envUrl, supabaseAnonKey: envKey };
    return { configured: true, supabaseUrl: envUrl, supabaseAnonKey: envKey };
  }

  // Fetch from backend endpoint
  try {
    const res = await fetch('/api/auth/supabase/config');
    if (res.ok) {
      const data = await res.json();
      if (data.configured && data.supabaseUrl && data.supabaseAnonKey) {
        cachedConfig = { supabaseUrl: data.supabaseUrl, supabaseAnonKey: data.supabaseAnonKey };
        return { configured: true, supabaseUrl: data.supabaseUrl, supabaseAnonKey: data.supabaseAnonKey };
      }
    }
  } catch (err) {
    console.warn('[Supabase] Failed to query /api/auth/supabase/config:', err);
  }

  return { configured: false, supabaseUrl: '', supabaseAnonKey: '' };
}

/**
 * Get or initialize the Supabase client
 */
export async function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (cachedClient) return cachedClient;

  const config = await getSupabaseConfig();
  if (!config.configured || !config.supabaseUrl || !config.supabaseAnonKey) {
    return null;
  }

  try {
    cachedClient = createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      }
    });
    return cachedClient;
  } catch (err) {
    console.error('[Supabase] Failed to initialize Supabase client:', err);
    return null;
  }
}

/**
 * Trigger Google Sign In via Supabase OAuth
 */
export async function signInWithGoogleSupabase(redirectTo?: string): Promise<{ success: boolean; url?: string; error?: string }> {
  const client = await getSupabaseClient();
  if (!client) {
    return { 
      success: false, 
      error: 'Supabase is not configured. Please provide SUPABASE_URL and SUPABASE_ANON_KEY / SUPABASE_KEY in settings or .env.' 
    };
  }

  const redirect = redirectTo || `${window.location.origin}/`;

  try {
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirect,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        }
      }
    });

    if (error) {
      return { success: false, error: error.message };
    }

    if (data?.url) {
      return { success: true, url: data.url };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'Google OAuth via Supabase failed' };
  }
}
