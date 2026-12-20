import { describe, expect, it } from 'vitest'
import { getAuthErrorMessage } from './authErrors'

describe('getAuthErrorMessage', () => {
  it('explains email rate limits without suggesting a security bypass', () => {
    expect(getAuthErrorMessage(
      { code: 'over_email_send_rate_limit', message: 'email rate limit exceeded' },
      'signup',
    )).toMatch(/wait before trying again/i)
  })

  it('does not expose raw invalid-credential details', () => {
    expect(getAuthErrorMessage(
      { code: 'invalid_credentials', message: 'Invalid login credentials' },
      'login',
    )).toBe('Email or password is incorrect.')
  })

  it('guides unconfirmed users to verify their email', () => {
    expect(getAuthErrorMessage(
      { code: 'email_not_confirmed', message: 'Email not confirmed' },
      'login',
    )).toMatch(/verify your email/i)
  })
})
