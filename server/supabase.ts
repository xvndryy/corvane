import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabaseServerClient: SupabaseClient | null = null;

export function getSupabaseEnvConfig() {
  const supabaseUrl = 
    process.env.SUPABASE_URL || 
    process.env.VITE_SUPABASE_URL || 
    '';

  const supabaseAnonKey = 
    process.env.SUPABASE_ANON_KEY || 
    process.env.SUPABASE_KEY || 
    process.env.SUPABASE_AI_KEY || 
    process.env.VITE_SUPABASE_ANON_KEY || 
    process.env.VITE_SUPABASE_KEY || 
    '';

  const isConfigured = Boolean(supabaseUrl && supabaseAnonKey && supabaseUrl.includes('supabase.co'));

  return {
    isConfigured,
    supabaseUrl,
    supabaseAnonKey
  };
}

export function getSupabaseServerClient(): SupabaseClient | null {
  const { isConfigured, supabaseUrl, supabaseAnonKey } = getSupabaseEnvConfig();
  if (!isConfigured) return null;

  if (!supabaseServerClient) {
    try {
      supabaseServerClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      });
      console.log('[Supabase Server] Initialized Supabase client for project:', supabaseUrl);
    } catch (err) {
      console.error('[Supabase Server] Error initializing client:', err);
      return null;
    }
  }

  return supabaseServerClient;
}
