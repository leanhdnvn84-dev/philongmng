import { createClient, SupabaseClient } from '@supabase/supabase-js'

// Clients are created lazily (on first use), not at import time.
// Importing this module during `next build` must not require runtime secrets.
function requireEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`)
  }
  return value
}

let anonClient: SupabaseClient | null = null
let adminClient: SupabaseClient | null = null

// Public client (anon key). Access is governed by Row Level Security.
export function getSupabase(): SupabaseClient {
  if (!anonClient) {
    anonClient = createClient(
      requireEnv('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL),
      requireEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
    )
  }
  return anonClient
}

// Server-only client (service role bypasses RLS).
// Never import this from a client component.
export function getSupabaseAdmin(): SupabaseClient {
  if (!adminClient) {
    adminClient = createClient(
      requireEnv('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL),
      requireEnv('SUPABASE_SERVICE_ROLE_KEY', process.env.SUPABASE_SERVICE_ROLE_KEY)
    )
  }
  return adminClient
}
