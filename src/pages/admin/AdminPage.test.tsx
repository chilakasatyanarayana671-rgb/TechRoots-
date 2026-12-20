import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AdminPage from './AdminPage'

const mocks = vi.hoisted(() => ({
  getSupabaseClient: vi.fn(),
  rpc: vi.fn(),
}))

vi.mock('../../lib/supabase', () => ({
  getSupabaseClient: mocks.getSupabaseClient,
  isSupabaseConfigured: true,
}))

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/admin/dashboard']}>
      <AdminPage />
    </MemoryRouter>,
  )
}

describe('admin dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getSupabaseClient.mockResolvedValue({ rpc: mocks.rpc })
  })

  it('renders metrics returned by the permission-checked database function', async () => {
    mocks.rpc.mockResolvedValue({
      data: [{
        target_schools: 3,
        completed_workshops: 2,
        students_reached: 41,
        teaching_hours: 8.5,
      }],
      error: null,
    })

    renderDashboard()

    expect(await screen.findByText('41')).toBeInTheDocument()
    expect(screen.getByText('8.5')).toBeInTheDocument()
    expect(mocks.rpc).toHaveBeenCalledWith('admin_get_dashboard_summary')
  })

  it('shows a database error instead of placeholder metrics when the RPC fails', async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { message: 'permission denied' },
    })

    renderDashboard()

    expect(await screen.findByRole('alert')).toHaveTextContent(/Could not load live dashboard data/)
    expect(screen.getAllByText('Unavailable')).toHaveLength(4)
  })
})
