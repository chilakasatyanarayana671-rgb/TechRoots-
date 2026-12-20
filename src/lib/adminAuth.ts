import type { SupabaseClient } from '@supabase/supabase-js'

const adminRoles = [
  'super_admin',
  'administrator',
  'team_lead',
  'program_coordinator',
  'trainer',
  'content_manager',
] as const

export async function hasAdminAccess(client: SupabaseClient): Promise<boolean> {
  const checks = await Promise.all(
    adminRoles.map((role_name) => client.rpc('has_role', { role_name })),
  )
  const failedCheck = checks.find((check) => check.error)
  if (failedCheck?.error) {
    throw new Error(`Could not verify account permissions: ${failedCheck.error.message}`)
  }
  return checks.some((check) => check.data === true)
}
