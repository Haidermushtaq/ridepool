import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, Phone, Mail, ArrowLeft, Car, User, CheckCircle, XCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../store/authStore'
import type { Profile } from '../store/authStore'

type Tab = 'login' | 'signup'

const BRAND = {
  passenger: { color: '#6C63FF', bg: 'rgba(108,99,255,0.12)', label: 'Passenger', icon: '🧍' },
  driver:    { color: '#00D4AA', bg: 'rgba(0,212,170,0.12)',   label: 'Driver',    icon: '🚗' },
}

const ROLE_HOME = { passenger: '/rider', driver: '/driver', admin: '/admin' } as const

const INPUT: React.CSSProperties = {
  width: '100%', padding: '14px 16px 14px 44px',
  background: '#0F0F1A', border: '1px solid rgba(108,99,255,0.2)',
  borderRadius: 12, color: '#fff', fontSize: 15, outline: 'none', boxSizing: 'border-box',
}

interface PwRule { label: string; pass: boolean }

function passwordRules(pw: string): PwRule[] {
  return [
    { label: 'At least 8 characters',       pass: pw.length >= 8 },
    { label: 'One uppercase letter (A–Z)',   pass: /[A-Z]/.test(pw) },
    { label: 'One number (0–9)',             pass: /[0-9]/.test(pw) },
    { label: 'One special character (!@#…)', pass: /[^A-Za-z0-9]/.test(pw) },
  ]
}

export default function AuthPage() {
  const { role } = useParams<{ role: string }>()
  const [searchParams] = useSearchParams()
  const r = (role === 'driver' ? 'driver' : 'passenger') as 'passenger' | 'driver'
  const brand = BRAND[r]
  const navigate = useNavigate()
  const { login } = useAuthStore()

  const [tab, setTab]       = useState<Tab>((searchParams.get('tab') as Tab) ?? 'signup')
  const [showPw, setShowPw] = useState(false)
  const [pwFocused, setPwFocused] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError]   = useState('')

  const [form, setForm] = useState({
    full_name: '', email: '', phone: '+92', password: '',
    vehicle: '', plate: '',
  })
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const rules = passwordRules(form.password)
  const pwValid = rules.every(r => r.pass)

  const submit = async () => {
    setError('')

    if (tab === 'signup' && !pwValid) {
      setError('Please fix the password issues above before continuing.')
      return
    }

    setLoading(true)
    try {
      if (tab === 'login') {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email: form.email,
          password: form.password,
        })
        if (authError) throw authError
        if (!data.session || !data.user) throw new Error('Login failed')

        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single()
        if (profileError || !profileData) throw new Error('Could not load profile')

        login(data.session.access_token, data.session.refresh_token ?? '', profileData as Profile)
        navigate(ROLE_HOME[profileData.role as keyof typeof ROLE_HOME] ?? '/rider', { replace: true })
      } else {
        // Signup — store full_name/phone/role in user_metadata so the
        // useAuth hook can recreate the profile after email confirmation
        const { data: authData, error: signUpError } = await supabase.auth.signUp({
          email: form.email,
          password: form.password,
          options: {
            data: { full_name: form.full_name, phone: form.phone, role: r },
            emailRedirectTo: window.location.origin,
          },
        })
        if (signUpError) throw signUpError
        if (!authData.user) throw new Error('Signup failed')

        if (!authData.session) {
          // Email confirmation required — profile will be created on first login
          setError('✉️ Check your inbox and confirm your email, then sign in here.')
          setLoading(false)
          return
        }

        // Email confirmation off — session available immediately
        const profilePayload = {
          id: authData.user.id,
          email: form.email,
          full_name: form.full_name,
          phone: form.phone,
          role: r,
          rating: 5.0,
          total_trips: 0,
        }
        const { error: insertError } = await supabase.from('profiles').insert(profilePayload)

        if (insertError?.code === '23505') {
          // Account already exists — fetch the real profile and log them in
          const { data: existing } = await supabase
            .from('profiles').select('*').eq('id', authData.user!.id).maybeSingle()
          if (existing) {
            login(authData.session.access_token, authData.session.refresh_token ?? '', existing as Profile)
            navigate(ROLE_HOME[existing.role as keyof typeof ROLE_HOME] ?? '/rider', { replace: true })
            return
          }
          setError('This email is already registered. Please sign in instead.')
          setTab('login')
          setLoading(false)
          return
        }

        if (insertError) throw insertError

        login(authData.session.access_token, authData.session.refresh_token ?? '', profilePayload as Profile)
        navigate(r === 'driver' ? '/driver' : '/rider', { replace: true })
      }
    } catch (e: any) {
      setError(e?.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#0F0F1A',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px',
    }}>
      <div style={{ width: '100%', maxWidth: 440 }}>
        <button
          onClick={() => navigate('/auth/login')}
          style={{ background: 'none', border: 'none', color: '#8888AA', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 28, fontSize: 14 }}
        >
          <ArrowLeft size={16} /> Choose role
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 }}>
          <div style={{ background: brand.bg, border: `1px solid ${brand.color}44`, borderRadius: 10, padding: '6px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 18 }}>{brand.icon}</span>
            <span style={{ color: brand.color, fontWeight: 600, fontSize: 14 }}>{brand.label}</span>
          </div>
        </div>

        <h1 style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 32, fontWeight: 800, color: '#fff', margin: '0 0 6px', letterSpacing: '-1px' }}>
          {tab === 'login' ? 'Welcome back' : 'Create account'}
        </h1>
        <p style={{ color: '#8888AA', margin: '0 0 32px', fontSize: 15 }}>
          {tab === 'login' ? 'Sign in to continue' : `Join as a ${brand.label.toLowerCase()} today`}
        </p>

        {/* Tab toggle */}
        <div style={{ display: 'flex', background: '#1A1A2E', borderRadius: 12, padding: 4, marginBottom: 28, border: '1px solid rgba(108,99,255,0.15)' }}>
          {(['login', 'signup'] as Tab[]).map((t) => (
            <button key={t} onClick={() => { setTab(t); setError('') }} style={{
              flex: 1, padding: '10px', border: 'none', cursor: 'pointer', borderRadius: 10,
              background: tab === t ? brand.color : 'transparent',
              color: tab === t ? '#fff' : '#8888AA',
              fontWeight: 600, fontSize: 14, transition: 'all 0.2s',
            }}>
              {t === 'login' ? 'Sign In' : 'Sign Up'}
            </button>
          ))}
        </div>

        {/* Form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {tab === 'signup' && (
            <div style={{ position: 'relative' }}>
              <User size={16} color="#8888AA" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
              <input style={INPUT} placeholder="Full name" value={form.full_name} onChange={e => set('full_name', e.target.value)} />
            </div>
          )}
          <div style={{ position: 'relative' }}>
            <Mail size={16} color="#8888AA" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
            <input style={INPUT} placeholder="Email address" type="email" value={form.email} onChange={e => set('email', e.target.value)} />
          </div>
          {tab === 'signup' && (
            <div style={{ position: 'relative' }}>
              <Phone size={16} color="#8888AA" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
              <input style={INPUT} placeholder="Phone number" value={form.phone} onChange={e => set('phone', e.target.value)} />
            </div>
          )}

          {/* Password field */}
          <div>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 16, color: '#8888AA' }}>🔒</span>
              <input
                style={{ ...INPUT, paddingRight: 44 }}
                placeholder="Password"
                type={showPw ? 'text' : 'password'}
                value={form.password}
                onChange={e => set('password', e.target.value)}
                onFocus={() => setPwFocused(true)}
                onBlur={() => setPwFocused(false)}
                onKeyDown={e => e.key === 'Enter' && submit()}
              />
              <button onClick={() => setShowPw(!showPw)} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#8888AA' }}>
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {/* Password rules — show during signup when field has content or is focused */}
            {tab === 'signup' && (pwFocused || form.password.length > 0) && (
              <div style={{ marginTop: 8, padding: '10px 12px', background: '#12121F', border: '1px solid rgba(108,99,255,0.15)', borderRadius: 10, display: 'flex', flexDirection: 'column', gap: 5 }}>
                {rules.map(rule => (
                  <div key={rule.label} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: rule.pass ? '#00D4AA' : '#8888AA' }}>
                    {rule.pass
                      ? <CheckCircle size={12} color="#00D4AA" />
                      : <XCircle size={12} color="#555566" />}
                    {rule.label}
                  </div>
                ))}
              </div>
            )}
          </div>

          {tab === 'signup' && r === 'driver' && (
            <>
              <div style={{ position: 'relative' }}>
                <Car size={16} color="#8888AA" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
                <input style={INPUT} placeholder="Vehicle (e.g. Toyota Corolla 2022)" value={form.vehicle} onChange={e => set('vehicle', e.target.value)} />
              </div>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 14, color: '#8888AA' }}>🔤</span>
                <input style={INPUT} placeholder="Plate (e.g. LEB-789)" value={form.plate} onChange={e => set('plate', e.target.value)} />
              </div>
            </>
          )}
        </div>

        {error && (
          <div style={{
            marginTop: 14, padding: '10px 14px', borderRadius: 10, fontSize: 13,
            background: error.startsWith('✉️') ? 'rgba(0,212,170,0.10)' : 'rgba(255,107,107,0.12)',
            border: error.startsWith('✉️') ? '1px solid rgba(0,212,170,0.35)' : '1px solid rgba(255,107,107,0.3)',
            color: error.startsWith('✉️') ? '#00D4AA' : '#FF6B6B',
          }}>
            {error}
          </div>
        )}

        <button
          onClick={submit}
          disabled={loading}
          style={{
            width: '100%', marginTop: 20, padding: '15px',
            background: loading ? '#333' : brand.color,
            border: 'none', borderRadius: 12, color: '#fff',
            fontSize: 16, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
            fontFamily: '"Space Grotesk", sans-serif',
            boxShadow: loading ? 'none' : `0 0 25px ${brand.color}55`,
            transition: 'all 0.2s',
          }}
        >
          {loading ? 'Please wait...' : tab === 'login' ? 'Sign In' : 'Create Account'}
        </button>

        <p style={{ textAlign: 'center', marginTop: 20, color: '#8888AA', fontSize: 13 }}>
          {tab === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <span style={{ color: brand.color, cursor: 'pointer' }} onClick={() => { setTab(tab === 'login' ? 'signup' : 'login'); setError('') }}>
            {tab === 'login' ? 'Sign up' : 'Sign in'}
          </span>
        </p>
      </div>
    </div>
  )
}
