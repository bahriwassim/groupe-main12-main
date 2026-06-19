import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Variables d\'environnement Supabase manquantes:', {
    url: !!supabaseUrl,
    key: !!supabaseAnonKey
  })
}

/**
 * Supabase Client for Browser/Client Components
 * 
 * SECURITY NOTE:
 * - Uses ANON KEY which respects RLS policies
 * - Safe to use in client components
 * - Automatically handles authentication
 * 
 * For admin operations that bypass RLS:
 * - Use getSupabaseAdmin() from '@/lib/supabase-server'
 * - Only available in server-side code (API routes, Server Components)
 */
export const supabase = createBrowserClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
    global: {
      headers: {
        'X-Client-Info': 'essoukri-browser-client',
      },
    },
  }
)
