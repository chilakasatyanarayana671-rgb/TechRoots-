import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'

const mocks = vi.hoisted(() => ({
  getSupabaseClient: vi.fn(),
}))

vi.mock('../lib/supabase', () => ({
  getSupabaseClient: mocks.getSupabaseClient,
}))

type MockOptions = {
  access?: string
  authenticated?: boolean
  signOutError?: string
}

function createClient({ access = 'approved', authenticated = false, signOutError }: MockOptions = {}) {
  let session: Session | null = authenticated
    ? ({
        user: {
          id: 'test-user',
          email: 'student@example.org',
          email_confirmed_at: '2026-12-06T12:00:00.000Z',
        },
      } as Session)
    : null

  const auth = {
    getSession: vi.fn(async () => ({ data: { session }, error: null })),
    onAuthStateChange: vi.fn(() => ({
      data: { subscription: { unsubscribe: vi.fn() } },
    })),
    signInWithPassword: vi.fn(async () => {
      session = {
        user: {
          id: 'test-user',
          email: 'student@example.org',
          email_confirmed_at: '2026-12-06T12:00:00.000Z',
        },
      } as Session
      return { data: { session }, error: null }
    }),
    signInWithOtp: vi.fn(),
    resend: vi.fn(async () => ({ data: {}, error: null })),
    signUp: vi.fn(async (_credentials: unknown) => ({
      data: { session: null },
      error: null,
    })),
    signOut: vi.fn(async () => {
      if (signOutError) return { error: { message: signOutError } }
      session = null
      return { error: null }
    }),
  }
  const client = {
    auth,
    rpc: vi.fn(async () => ({ data: access, error: null })),
    from: vi.fn((table: string) => {
      const profileRow =
        table === 'portal_students'
          ? [
              {
                user_id: 'test-user',
                school_id: 'school-1',
                student_name: 'Student Example',
                class: 8,
                section: 'A',
                status: access,
                email: 'student@example.org',
                portal_schools: {
                  name: 'Example School',
                  status: access === 'approved' ? 'approved' : 'pending',
                },
              },
            ]
          : []
      const profileQuery = Promise.resolve({
        data: profileRow,
        error: null,
      }) as Promise<{ data: unknown[]; error: null }> & {
        limit: (count: number) => Promise<{ data: unknown[]; error: null }>
      }
      Object.assign(profileQuery, { order: async () => ({ data: [], error: null }) })
      profileQuery.limit = async () => Promise.resolve({ data: profileRow, error: null })
      return {
        select: vi.fn(() => {
          const query = Promise.resolve({ data: [], error: null }) as Promise<{
            data: unknown[]
            error: null
          }> & {
            eq: (column: string, value: unknown) => typeof profileQuery
          }
          query.eq = () => profileQuery
          return query
        }),
        upsert: vi.fn(async () => ({ error: null })),
        update: vi.fn(() => ({
          eq: vi.fn(async () => ({ error: null })),
        })),
        insert: vi.fn(async () => ({ error: null })),
      }
    }),
    storage: {},
  } as unknown as SupabaseClient

  mocks.getSupabaseClient.mockResolvedValue(client)
  return { client, auth }
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  mocks.getSupabaseClient.mockReset()
  localStorage.clear()
})

describe('Student Portal application', () => {
  it('renders admin login and public navigation without a registration link', async () => {
    createClient()
    renderAt('/login')

    expect(await screen.findByRole('heading', { name: 'Super Admin sign in' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Meet Our Team' })).toHaveAttribute('href', '/team')
    expect(screen.queryByRole('link', { name: 'Register' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Virtual Lab' })).toHaveAttribute('href', '/virtual-lab')
  })

  it('shows resend verification controls for an unconfirmed login', async () => {
    const { auth } = createClient({ access: 'guest' })
    auth.signInWithPassword.mockResolvedValueOnce({
      data: { session: null },
      error: { code: 'email_not_confirmed', message: 'Email not confirmed' },
    } as never)
    const user = userEvent.setup()
    renderAt('/login')

    await user.type(await screen.findByLabelText('Email'), 'student@example.org')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/Email not verified/i)
    expect(
      await screen.findByRole('button', {
        name: 'Resend Verification Email',
      }),
    ).toBeEnabled()
  })

  it('uses password login and sends an authorized Super Admin to the admin dashboard', async () => {
    const { auth } = createClient({ access: 'admin' })
    const user = userEvent.setup()
    renderAt('/login')

    await user.type(await screen.findByLabelText('Email'), 'admin@example.org')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'admin@example.org',
      password: 'password123',
    })
    expect(auth.signUp).not.toHaveBeenCalled()
    expect(auth.signInWithOtp).not.toHaveBeenCalled()
    expect(await screen.findByRole('heading', { name: 'Super Admin' })).toBeVisible()
  })

  it('redirects an existing authorized session from login to the admin dashboard', async () => {
    createClient({ access: 'admin', authenticated: true })
    renderAt('/login')

    expect(await screen.findByRole('heading', { name: 'Super Admin' })).toBeVisible()
  })

  it('allows public lessons while withholding admin data for a pending account', async () => {
    const { client } = createClient({
      access: 'pending',
      authenticated: true,
    })
    renderAt('/')

    expect(await screen.findByText(/School approval pending/i)).toBeVisible()
    expect(client.from).toHaveBeenCalledWith('portal_topics')
    expect(client.from).not.toHaveBeenCalledWith('portal_schools')
    expect(client.from).not.toHaveBeenCalledWith('portal_student_feedback')
  })

  it('shows a rejected application and does not open protected content', async () => {
    createClient({
      access: 'rejected',
      authenticated: true,
    })
    renderAt('/login')

    expect(await screen.findByText(/Application rejected/i)).toBeVisible()
  })

  it('redirects pending students from admin to the sign-in page with their status', async () => {
    const { client } = createClient({ access: 'pending', authenticated: true })
    renderAt('/admin')
    expect(await screen.findByRole('heading', { name: 'Super Admin sign in' })).toBeVisible()
    expect(await screen.findByText(/School approval pending/i)).toBeVisible()
    expect(client.from).not.toHaveBeenCalledWith('portal_schools')
  })

  it('keeps administrative data unavailable to an approved student', async () => {
    const { client } = createClient({
      access: 'approved',
      authenticated: true,
    })
    renderAt('/')

    expect(await screen.findByRole('heading', { name: 'Curriculum topics' })).toBeVisible()
    expect(screen.getByRole('progressbar')).toBeVisible()
    expect(screen.queryByRole('heading', { name: /Technology around us/i })).toBeNull()
    expect(screen.queryByLabelText('Everyday technology examples')).toBeNull()
    await userEvent.click(screen.getByRole('link', { name: 'Technology Around Us' }))
    const examples = await screen.findByLabelText('Everyday technology examples')
    expect(examples.querySelectorAll('article')).toHaveLength(10)
    expect(examples.querySelectorAll('img,svg')).toHaveLength(10)
    expect(examples.querySelector('input,button,select,video,canvas')).toBeNull()
    expect(client.from).toHaveBeenCalledWith('portal_topics')
    expect(client.from).not.toHaveBeenCalledWith('portal_schools')
  })

  it('registers students with the school approval metadata', async () => {
    const { auth } = createClient()
    const user = userEvent.setup()
    renderAt('/signup')
    await user.type(await screen.findByLabelText('Full name'), 'Student Example')
    await user.type(screen.getByLabelText('School name'), 'Example School')
    await user.type(screen.getByLabelText('Section'), 'A')
    await user.type(screen.getByLabelText('Email address'), 'student@example.org')
    await user.type(screen.getByLabelText('Password'), 'example1234')
    await user.type(screen.getByLabelText('Confirm password'), 'example1234')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          data: {
            portal_student: true,
            student_name: 'Student Example',
            school_name: 'Example School',
            section: 'A',
            class: 8,
          },
        }),
      }),
    )
  })
  it('signs in approved students and loads only their progress', async () => {
    const { auth, client } = createClient()
    const user = userEvent.setup()
    renderAt('/student-login')
    await user.type(await screen.findByLabelText('Email address'), 'student@example.org')
    await user.type(screen.getByLabelText('Password'), 'example1234')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('heading', { name: 'My Learning Progress' })).toBeVisible()
    expect(auth.signOut).not.toHaveBeenCalled()
    expect(client.from).toHaveBeenCalledWith('portal_learning_progress')
  })
  it('surfaces logout errors rather than pretending the session ended', async () => {
    const { auth } = createClient({
      access: 'admin',
      authenticated: true,
      signOutError: 'Session could not be revoked',
    })
    const user = userEvent.setup()
    renderAt('/admin')

    await user.click(await screen.findByRole('button', { name: 'Sign out' }))

    expect(auth.signOut).toHaveBeenCalledOnce()
    expect(await screen.findByRole('alert')).toHaveTextContent('Session could not be revoked')
    expect(screen.getByRole('heading', { name: 'Super Admin' })).toBeVisible()
  })

  it('logs out and returns the user to the login page', async () => {
    const { auth } = createClient({ access: 'approved', authenticated: true })
    const user = userEvent.setup()
    renderAt('/')

    await user.click(await screen.findByRole('button', { name: 'Sign out' }))

    expect(auth.signOut).toHaveBeenCalledOnce()
    expect(await screen.findByRole('heading', { name: 'Student login' })).toBeVisible()
  })
})
