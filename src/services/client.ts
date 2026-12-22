import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url: string | undefined = import.meta.env.VITE_SUPABASE_URL
const key: string | undefined = import.meta.env.VITE_SUPABASE_KEY

/** A letter link that has expired or was used comes back with an error instead of a code. */
const query = new URLSearchParams(window.location.search)
const fragment = new URLSearchParams(window.location.hash.slice(1))
const failed = query.has('error_code') || fragment.has('error_code')
export const cameFromLetter = failed || query.has('code')
if (failed) window.history.replaceState(null, '', window.location.pathname)

/**
 * Null in the one-file preview and in tests: then everything stays in this browser.
 * PKCE keeps the session out of the hash, which belongs to the router.
 */
export const client: SupabaseClient | null =
  url && key && import.meta.env.MODE !== 'preview' && import.meta.env.MODE !== 'test'
    ? createClient(url, key, { auth: { flowType: 'pkce' } })
    : null
