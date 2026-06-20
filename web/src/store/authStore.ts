import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Profile {
  id: string
  email: string
  full_name: string
  phone?: string
  role: 'passenger' | 'driver' | 'admin'
  rating: number
  total_trips: number
  avatar_url?: string
}

interface AuthStore {
  token: string | null
  refreshToken: string | null
  profile: Profile | null
  loading: boolean
  login: (token: string, refreshToken: string, profile: Profile) => void
  logout: () => void
  setLoading: (loading: boolean) => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      token: null,
      refreshToken: null,
      profile: null,
      loading: true,
      login: (token, refreshToken, profile) => set({ token, refreshToken, profile }),
      logout: () => set({ token: null, refreshToken: null, profile: null }),
      setLoading: (loading) => set({ loading }),
    }),
    {
      name: 'ridepool-auth',
      // loading must not be persisted — it must always start as true on page load
      partialize: (state) => ({
        token: state.token,
        refreshToken: state.refreshToken,
        profile: state.profile,
      }),
    }
  )
)
