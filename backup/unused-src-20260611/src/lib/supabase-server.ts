import { createClient } from '@supabase/supabase-js'

/**
 * Get Supabase Admin Client (SERVER-SIDE ONLY)
 * 
 * SECURITY WARNING:
 * - This function uses the SERVICE ROLE KEY which bypasses ALL RLS policies
 * - ONLY import this in:
 *   1. API Routes (app/api/...)
 *   2. Server Components (no 'use client')
 *   3. Server Actions
 * - NEVER use in Client Components
 * 
 * @throws Error if SUPABASE_SERVICE_ROLE_KEY is not configured
 */
export function getSupabaseAdmin() {
  if (typeof window !== 'undefined') {
    throw new Error(
      'SECURITY ERROR: getSupabaseAdmin() called on client side! ' +
      'This function can only be used in server-side code.'
    )
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'Supabase configuration error: Missing SUPABASE_SERVICE_ROLE_KEY. ' +
      'This should only be set in server environment variables.'
    )
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        'X-Client-Info': 'essoukri-admin-server',
      },
    },
  })
}
