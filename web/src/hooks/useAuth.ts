import { useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../store/authStore'
import type { Profile } from '../store/authStore'

export function useAuth() {
  const { login, logout, setLoading } = useAuthStore()

  useEffect(() => {
    let mounted = true

    const fetchAndSync = async (
      userId: string,
      email: string,
      accessToken: string,
      refreshToken: string,
      userMeta?: Record<string, unknown>,
    ) => {
      const { data: existing } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (existing) {
        if (mounted) login(accessToken, refreshToken, existing as Profile)
        return
      }

      // No profile yet — only create one from metadata after email confirmation
      const meta = userMeta ?? {}
      if (!meta.role) return

      const created: Profile = {
        id: userId,
        email,
        full_name: (meta.full_name as string) ?? '',
        phone:     (meta.phone as string) ?? '',
        role:      (meta.role as Profile['role']),
        rating:    5.0,
        total_trips: 0,
      }

      const { error } = await supabase.from('profiles').insert(created)

      if (error?.code === '23505') {
        // Race condition: another concurrent call already inserted it — just fetch
        const { data: retry } = await supabase
          .from('profiles').select('*').eq('id', userId).maybeSingle()
        if (mounted && retry) login(accessToken, refreshToken, retry as Profile)
        return
      }

      if (!error && mounted) login(accessToken, refreshToken, created)
    }

    // Single source of truth: onAuthStateChange fires INITIAL_SESSION on mount,
    // so we don't need a separate getSession() call (that caused duplicate inserts).
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (!mounted) return
        if (session?.user) {
          await fetchAndSync(
            session.user.id,
            session.user.email ?? '',
            session.access_token,
            session.refresh_token ?? '',
            session.user.user_metadata,
          )
          if (mounted) setLoading(false)
        } else {
          logout()
          if (mounted) setLoading(false)
        }
      },
    )

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])
}
