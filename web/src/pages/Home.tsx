import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Car, User, ArrowRight, Zap } from 'lucide-react'
import { useAuthStore } from '../store/authStore'

export default function Home() {
  const navigate = useNavigate()
  const { token, profile, loading } = useAuthStore()

  // already logged in → go straight to role's home (wait until auth is confirmed)
  useEffect(() => {
    if (!loading && token && profile) {
      const dest = profile.role === 'driver' ? '/driver' : profile.role === 'admin' ? '/admin' : '/rider'
      navigate(dest, { replace: true })
    }
  }, [loading, token, profile, navigate])

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0F0F1A',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 20px',
    }}>

      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div style={{
          width: 52, height: 52,
          background: 'linear-gradient(135deg, #6C63FF, #00D4AA)',
          borderRadius: 14,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 26,
          boxShadow: '0 0 24px rgba(108,99,255,0.5)',
        }}>
          🚗
        </div>
        <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 32, fontWeight: 800, color: '#fff', letterSpacing: '-1px' }}>
          Ride<span style={{ color: '#6C63FF' }}>Pool</span>
        </span>
      </div>

      {/* Badge */}
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        background: 'rgba(108,99,255,0.1)', border: '1px solid rgba(108,99,255,0.25)',
        borderRadius: 20, padding: '5px 14px', marginBottom: 28, fontSize: 12, color: '#6C63FF',
      }}>
        <Zap size={12} /> Algorithm-Driven Ride Pooling
      </div>

      {/* Heading */}
      <h1 style={{
        fontFamily: '"Space Grotesk", sans-serif',
        fontSize: 'clamp(28px, 5vw, 52px)',
        fontWeight: 800,
        color: '#fff',
        margin: '0 0 12px',
        textAlign: 'center',
        letterSpacing: '-1.5px',
        lineHeight: 1.1,
      }}>
        How are you riding today?
      </h1>
      <p style={{ color: '#8888AA', fontSize: 16, margin: '0 0 52px', textAlign: 'center' }}>
        Choose your role to sign up or sign in
      </p>

      {/* Role Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20, maxWidth: 680, width: '100%' }}>

        {/* Passenger */}
        <RoleCard
          icon={<User size={36} color="#6C63FF" />}
          iconBg="rgba(108,99,255,0.12)"
          iconBorder="rgba(108,99,255,0.3)"
          label="Passenger"
          labelColor="#6C63FF"
          description="Book smart rides across the city and split fares with nearby riders."
          primaryLabel="Sign Up"
          secondaryLabel="Sign In"
          primaryColor="#6C63FF"
          border="rgba(108,99,255,0.18)"
          glow="rgba(108,99,255,0.06)"
          onSignUp={() => navigate('/auth/passenger')}
          onSignIn={() => navigate('/auth/passenger?tab=login')}
        />

        {/* Driver */}
        <RoleCard
          icon={<Car size={36} color="#00D4AA" />}
          iconBg="rgba(0,212,170,0.12)"
          iconBorder="rgba(0,212,170,0.3)"
          label="Driver"
          labelColor="#00D4AA"
          description="Go online, accept rides, and earn money on your own schedule."
          primaryLabel="Sign Up"
          secondaryLabel="Sign In"
          primaryColor="#00D4AA"
          border="rgba(0,212,170,0.18)"
          glow="rgba(0,212,170,0.06)"
          onSignUp={() => navigate('/auth/driver')}
          onSignIn={() => navigate('/auth/driver?tab=login')}
        />
      </div>

      {/* Divider */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, maxWidth: 680, width: '100%', margin: '36px 0 0' }}>
        <div style={{ flex: 1, height: 1, background: 'rgba(108,99,255,0.1)' }} />
        <span style={{ color: '#444', fontSize: 12 }}>or</span>
        <div style={{ flex: 1, height: 1, background: 'rgba(108,99,255,0.1)' }} />
      </div>

      {/* Algorithm visualizer CTA */}
      <button
        onClick={() => navigate('/algorithm')}
        style={{
          marginTop: 20,
          background: 'transparent',
          border: '1px solid rgba(108,99,255,0.2)',
          borderRadius: 10,
          color: '#8888AA',
          fontSize: 13,
          fontWeight: 500,
          cursor: 'pointer',
          padding: '10px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: 7,
          transition: 'all 0.2s',
        }}
        onMouseEnter={e => { e.currentTarget.style.color = '#6C63FF'; e.currentTarget.style.borderColor = 'rgba(108,99,255,0.4)' }}
        onMouseLeave={e => { e.currentTarget.style.color = '#8888AA'; e.currentTarget.style.borderColor = 'rgba(108,99,255,0.2)' }}
      >
        Explore the Algorithm Visualizer <ArrowRight size={14} />
      </button>
    </div>
  )
}

interface RoleCardProps {
  icon: React.ReactNode
  iconBg: string
  iconBorder: string
  label: string
  labelColor: string
  description: string
  primaryLabel: string
  secondaryLabel: string
  primaryColor: string
  border: string
  glow: string
  onSignUp: () => void
  onSignIn: () => void
}

function RoleCard({ icon, iconBg, iconBorder, label, labelColor, description, primaryLabel, secondaryLabel, primaryColor, border, glow, onSignUp, onSignIn }: RoleCardProps) {
  return (
    <div
      style={{
        background: '#1A1A2E',
        border: `1px solid ${border}`,
        borderRadius: 20,
        padding: '32px 28px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        boxShadow: `0 0 40px ${glow}`,
        transition: 'transform 0.2s, box-shadow 0.2s',
        cursor: 'default',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px)'
        ;(e.currentTarget as HTMLDivElement).style.boxShadow = `0 16px 48px ${glow.replace('0.06', '0.16')}, 0 0 0 1px ${border}`
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)'
        ;(e.currentTarget as HTMLDivElement).style.boxShadow = `0 0 40px ${glow}`
      }}
    >
      {/* Icon */}
      <div style={{
        width: 72, height: 72,
        borderRadius: 18,
        background: iconBg,
        border: `1px solid ${iconBorder}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginBottom: 16,
      }}>
        {icon}
      </div>

      {/* Label */}
      <span style={{
        background: `${labelColor}18`, color: labelColor,
        border: `1px solid ${labelColor}35`,
        borderRadius: 20, padding: '3px 12px', fontSize: 12,
        fontWeight: 700, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 12,
      }}>
        {label}
      </span>

      <p style={{ color: '#AAAABC', fontSize: 14, lineHeight: 1.6, margin: '0 0 28px' }}>
        {description}
      </p>

      {/* Sign Up */}
      <button
        onClick={onSignUp}
        style={{
          width: '100%', padding: '13px',
          background: primaryColor, border: 'none',
          borderRadius: 11, color: '#fff',
          fontSize: 15, fontWeight: 700,
          cursor: 'pointer', marginBottom: 10,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
          fontFamily: '"Space Grotesk", sans-serif',
          boxShadow: `0 0 18px ${primaryColor}55`,
          transition: 'opacity 0.15s',
        }}
        onMouseEnter={e => (e.currentTarget.style.opacity = '0.85')}
        onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
      >
        {primaryLabel} <ArrowRight size={15} />
      </button>

      {/* Sign In */}
      <button
        onClick={onSignIn}
        style={{
          width: '100%', padding: '12px',
          background: 'transparent',
          border: `1px solid ${border}`,
          borderRadius: 11, color: '#8888AA',
          fontSize: 14, fontWeight: 600,
          cursor: 'pointer',
          fontFamily: '"Space Grotesk", sans-serif',
          transition: 'all 0.15s',
        }}
        onMouseEnter={e => { e.currentTarget.style.color = labelColor; e.currentTarget.style.borderColor = labelColor + '60' }}
        onMouseLeave={e => { e.currentTarget.style.color = '#8888AA'; e.currentTarget.style.borderColor = border }}
      >
        {secondaryLabel}
      </button>
    </div>
  )
}
