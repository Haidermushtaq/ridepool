import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, User } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { supabase } from '../lib/supabase'

const ROLE_LINKS: Record<string, { path: string; label: string }[]> = {
  passenger: [
    { path: '/rider',     label: 'Rider' },
    { path: '/algorithm', label: 'Visualizer' },
  ],
  driver: [
    { path: '/driver',    label: 'Driver' },
    { path: '/algorithm', label: 'Visualizer' },
  ],
  admin: [
    { path: '/admin',     label: 'Dashboard' },
    { path: '/algorithm', label: 'Visualizer' },
  ],
}

const ROLE_COLOR: Record<string, string> = {
  passenger: '#6C63FF',
  driver:    '#00D4AA',
  admin:     '#F59E0B',
}

// Pages that handle their own auth UI — hide nav links and auth buttons
const BARE_PAGES = ['/get-started']

export default function Navbar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { profile, token, logout } = useAuthStore()

  const isBare = BARE_PAGES.includes(pathname) || pathname.startsWith('/auth/')
  const roleColor = profile ? (ROLE_COLOR[profile.role] ?? '#8888AA') : '#8888AA'
  const navLinks = profile ? (ROLE_LINKS[profile.role] ?? []) : []

  const handleLogout = async () => {
    logout()
    await supabase.auth.signOut()
    navigate('/', { replace: true })
  }

  return (
    <nav style={{
      background: '#1A1A2E',
      borderBottom: '1px solid rgba(108,99,255,0.15)',
      position: 'sticky',
      top: 0,
      zIndex: 1000,
    }}>
      <div style={{
        maxWidth: 1280,
        margin: '0 auto',
        padding: '0 24px',
        display: 'flex',
        alignItems: 'center',
        height: 60,
        justifyContent: 'space-between',
      }}>

        {/* Logo */}
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 9 }}>
          <div style={{
            width: 34, height: 34,
            background: 'linear-gradient(135deg, #6C63FF, #00D4AA)',
            borderRadius: 9,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 17,
            boxShadow: '0 0 10px rgba(108,99,255,0.45)',
          }}>
            🚗
          </div>
          <span style={{ color: '#fff', fontFamily: '"Space Grotesk", sans-serif', fontWeight: 700, fontSize: 19, letterSpacing: '-0.5px' }}>
            Ride<span style={{ color: '#6C63FF' }}>Pool</span>
          </span>
        </Link>

        {/* Role-filtered nav links — only when logged in and not on bare pages */}
        {token && profile && !isBare && (
          <div style={{ display: 'flex', gap: 4 }}>
            {navLinks.map(link => {
              const active = pathname === link.path
              return (
                <Link key={link.path} to={link.path} style={{
                  color: active ? '#6C63FF' : '#8888AA',
                  textDecoration: 'none',
                  fontSize: 13,
                  fontWeight: 500,
                  padding: '6px 13px',
                  borderRadius: 8,
                  background: active ? 'rgba(108,99,255,0.12)' : 'transparent',
                  border: active ? '1px solid rgba(108,99,255,0.3)' : '1px solid transparent',
                  transition: 'all 0.2s',
                }}>
                  {link.label}
                </Link>
              )
            })}
          </div>
        )}

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {token && profile ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 30, height: 30, borderRadius: '50%',
                  background: `${roleColor}22`, border: `1px solid ${roleColor}55`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <User size={13} color={roleColor} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                  <span style={{ color: '#fff', fontSize: 13, fontWeight: 600 }}>
                    {profile.full_name?.split(' ')[0] ?? 'User'}
                  </span>
                  <span style={{ color: roleColor, fontSize: 11, textTransform: 'capitalize' }}>
                    {profile.role}
                  </span>
                </div>
              </div>
              <button
                onClick={handleLogout}
                style={{
                  background: 'rgba(255,107,107,0.08)',
                  border: '1px solid rgba(255,107,107,0.25)',
                  borderRadius: 8, color: '#FF6B6B',
                  cursor: 'pointer', padding: '6px 10px',
                  display: 'flex', alignItems: 'center', gap: 5,
                  fontSize: 13, fontWeight: 500, transition: 'all 0.2s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,107,107,0.18)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,107,107,0.08)')}
              >
                <LogOut size={13} /> Sign out
              </button>
            </>
          ) : (
            !isBare && (
              <Link to="/auth/login" style={{
                color: '#8888AA', textDecoration: 'none', fontSize: 13,
                fontWeight: 600, padding: '7px 14px', borderRadius: 8,
                border: '1px solid rgba(136,136,170,0.2)',
              }}>
                Sign In / Sign Up
              </Link>
            )
          )}
        </div>
      </div>
    </nav>
  )
}
