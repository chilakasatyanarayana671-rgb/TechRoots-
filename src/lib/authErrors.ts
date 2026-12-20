export type AuthOperation = 'login' | 'signup' | 'password-reset' | 'password-update' | 'logout'

export function getAuthErrorMessage(error: unknown, operation: AuthOperation): string {
  const record = typeof error === 'object' && error !== null
    ? error as { code?: unknown; message?: unknown }
    : undefined
  const code = typeof record?.code === 'string' ? record.code.toLowerCase() : ''
  const message = typeof record?.message === 'string' ? record.message.toLowerCase() : ''
  const description = `${code} ${message}`

  if (/rate.?limit|too many requests|email.*limit|over_email_send/.test(description)) {
    return 'Too many email requests were sent. Please wait before trying again. Repeated attempts will not bypass the limit.'
  }
  if (/invalid login credentials|invalid_credentials/.test(description)) {
    return 'Email or password is incorrect.'
  }
  if (/email not confirmed|email_not_confirmed/.test(description)) {
    return 'Please verify your email using the confirmation link before signing in.'
  }
  if (/user already registered|email_exists/.test(description)) {
    return 'An account may already exist for this email. Try signing in or requesting a password reset.'
  }
  if (/signup is disabled|signups not allowed|signup_disabled/.test(description)) {
    return 'Registration is currently unavailable. Please contact the site administrator.'
  }
  if (/weak_password|password should be|password is too short/.test(description)) {
    return 'Choose a longer password that meets the project password requirements.'
  }
  if (/failed to fetch|network|fetcherror|load failed/.test(description)) {
    return 'Could not reach Supabase. Check your internet connection and try again.'
  }

  switch (operation) {
    case 'login':
      return 'Could not sign in. Check your details and try again.'
    case 'signup':
      return 'Could not create the account. Check the details and try again.'
    case 'password-reset':
      return 'Could not request a password reset. Please try again later.'
    case 'password-update':
      return 'Could not update the password. Please try again.'
    case 'logout':
      return 'Could not sign out. Please try again.'
  }
}
