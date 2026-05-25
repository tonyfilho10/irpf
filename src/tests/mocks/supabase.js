import { vi } from 'vitest'

export const mockFrom = vi.fn()
export const mockSelect = vi.fn()
export const mockEq = vi.fn()
export const mockOr = vi.fn()
export const mockOrder = vi.fn()
export const mockInsert = vi.fn()
export const mockUpdate = vi.fn()
export const mockSingle = vi.fn()

const chainable = {
  select: mockSelect,
  eq: mockEq,
  or: mockOr,
  order: mockOrder,
  insert: mockInsert,
  update: mockUpdate,
  single: mockSingle,
}

Object.values(chainable).forEach(fn => fn.mockReturnValue(chainable))
mockFrom.mockReturnValue(chainable)

export const mockSupabase = {
  from: mockFrom,
  auth: {
    getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-1' } } }),
    getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
    signInWithPassword: vi.fn(),
    signOut: vi.fn(),
    onAuthStateChange: vi.fn().mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    }),
  },
}

vi.mock('../../lib/supabase', () => ({ supabase: mockSupabase }))
