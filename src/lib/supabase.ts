import type { SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const siteUrl = import.meta.env.VITE_SITE_URL as string | undefined

export const isSupabaseConfigured = Boolean(url && anonKey)

let clientPromise: Promise<SupabaseClient> | null = null

export function getAuthRedirectUrl(path: string): string {
  const origin = import.meta.env.DEV ? window.location.origin : siteUrl
  if (!origin) throw new Error('VITE_SITE_URL must be configured for authentication redirects.')

  let base: URL
  try {
    base = new URL(origin)
  } catch {
    throw new Error('VITE_SITE_URL must be an absolute URL.')
  }

  if (base.protocol !== 'https:' && !(import.meta.env.DEV && base.protocol === 'http:')) {
    throw new Error('Authentication redirects must use HTTPS outside local development.')
  }

  return new URL(path, base).toString()
}

// Supabase manages refresh and expiry. A tab-only session stays out of persistent storage.
const sessionStore = {
  getItem(key: string) {
    return sessionStorage.getItem(key) ?? localStorage.getItem(key)
  },
  setItem(key: string, value: string) {
    const temporary = localStorage.getItem('tr-session-mode') === 'tab'
    const dest = temporary ? sessionStorage : localStorage
    const other = temporary ? localStorage : sessionStorage
    other.removeItem(key)
    dest.setItem(key, value)
  },
  removeItem(key: string) {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
  },
}
export async function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (!url || !anonKey) return null
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(url, anonKey, { auth: { storage: sessionStore } }),
    )
  }
  return clientPromise
}
