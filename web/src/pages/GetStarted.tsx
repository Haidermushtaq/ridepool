import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Car, User, Star, Shield, DollarSign, Clock, MapPin, Users } from 'lucide-react'

const PASSENGER_PERKS = [
  { icon: MapPin,     text: 'Set pickup & dropoff from 15 city locations' },
  { icon: Users,      text: 'Pool with nearby riders — save up to 40%' },
  { icon: Clock,      text: 'Real-time ETA and live driver tracking' },
  { icon: Star,       text: 'Rate your ride and driver after each trip' },
]

const DRIVER_PERKS = [
  { icon: DollarSign, text: 'Earn per trip — daily & weekly earnings dashboard' },
  { icon: Users,      text: 'Accept solo or pooled rides from your queue' },
  { icon: Shield,     text: 'SOS safety button and verified passenger info' },
  { icon: Star,       text: 'Build your rating and grow your earnings' },
]

export default function GetStarted() {
  const navigate = useNavigate()

  return (
    <div style={{ minHeight: '100vh', background: '#0F0F1A', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px' }}>

      <button
        onClick={() => navigate('/')}
        style={{ position: 'absolute', top: 90, left: 32, background: 'none', border: 'none', color: '#8888AA', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}
      >
        <ArrowLeft size={16} /> Back to Home
      </button>

      <div style={{ textAlign: 'center', marginBottom: 52 }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          background: 'rgba(108,99,255,0.1)', border: '1px solid rgba(108,99,255,0.25)',
          borderRadius: 24, padding: '6px 18px', marginBottom: 20, fontSize: 13, color: '#6C63FF',
        }}>
          Welcome to RidePool
        </div>
        <h1 style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 'clamp(28px, 5vw, 48px)', fontWeight: 800, color: '#fff', margin: '0 0 14px', letterSpacing: '-1.5px', lineHeight: 1.1 }}>
          How would you like<br />to join?
        </h1>
        <p style={{ color: '#8888AA', fontSize: 16, margin: 0 }}>
          Choose your role to create your account
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, maxWidth: 760, width: '100%' }}>

        {/* Passenger Card */}
        <RoleCard
          icon={<User size={32} color="#6C63FF" />}
          iconBg="rgba(108,99,255,0.15)"
          iconBorder="rgba(108,99,255,0.3)"
          badge="Passenger"
          badgeColor="#6C63FF"
          title="I need a ride"
          subtitle="Book smart rides across the city"
          perks={PASSENGER_PERKS}
          perkColor="#6C63FF"
          ctaLabel="Sign up as Passenger"
          ctaColor="#6C63FF"
          ctaGlow="rgba(108,99,255,0.4)"
          secondaryLabel="Already have an account?"
          secondaryLink="Sign in"
          onClick={() => navigate('/auth/passenger')}
          onSecondary={() => navigate('/auth/passenger?tab=login')}
          border="rgba(108,99,255,0.2)"
          glow="rgba(108,99,255,0.06)"
        />

        {/* Driver Card */}
        <RoleCard
          icon={<Car size={32} color="#00D4AA" />}
          iconBg="rgba(0,212,170,0.15)"
          iconBorder="rgba(0,212,170,0.3)"
          badge="Driver"
          badgeColor="#00D4AA"
          title="I want to drive"
          subtitle="Earn money on your schedule"
          perks={DRIVER_PERKS}
          perkColor="#00D4AA"
          ctaLabel="Sign up as Driver"
          ctaColor="#00D4AA"
          ctaGlow="rgba(0,212,170,0.4)"
          secondaryLabel="Already a driver?"
          secondaryLink="Sign in"
          onClick={() => navigate('/auth/driver')}
          onSecondary={() => navigate('/auth/driver?tab=login')}
          border="rgba(0,212,170,0.2)"
          glow="rgba(0,212,170,0.06)"
        />
      </div>

      <p style={{ color: '#555', fontSize: 13, marginTop: 40, textAlign: 'center' }}>
        By signing up you agree to our Terms of Service and Privacy Policy
      </p>
    </div>
  )
}

interface RoleCardProps {
  icon: React.ReactNode
  iconBg: string
  iconBorder: string
  badge: string
  badgeColor: string
  title: string
  subtitle: string
  perks: { icon: any; text: string }[]
  perkColor: string
  ctaLabel: string
  ctaColor: string
  ctaGlow: string
  secondaryLabel: string
  secondaryLink: string
  onClick: () => void
  onSecondary: () => void
  border: string
  glow: string
}

function RoleCard({ icon, iconBg, iconBorder, badge, badgeColor, title, subtitle, perks, perkColor, ctaLabel, ctaColor, ctaGlow, secondaryLabel, secondaryLink, onClick, onSecondary, border, glow }: RoleCardProps) {
  return (
    <div
      style={{
        background: '#1A1A2E',
        border: `1px solid ${border}`,
        borderRadius: 20,
        padding: 32,
        display: 'flex',
        flexDirection: 'column',
        boxShadow: `0 0 40px ${glow}`,
        transition: 'transform 0.2s, box-shadow 0.2s',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px)'
        ;(e.currentTarget as HTMLDivElement).style.boxShadow = `0 12px 48px ${glow.replace('0.06', '0.14')}`
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)'
        ;(e.currentTarget as HTMLDivElement).style.boxShadow = `0 0 40px ${glow}`
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div style={{ width: 64, height: 64, borderRadius: 16, background: iconBg, border: `1px solid ${iconBorder}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {icon}
        </div>
        <span style={{ background: `${badgeColor}18`, color: badgeColor, border: `1px solid ${badgeColor}40`, borderRadius: 20, padding: '4px 12px', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {badge}
        </span>
      </div>

      <h2 style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 24, fontWeight: 700, color: '#fff', margin: '0 0 6px' }}>{title}</h2>
      <p style={{ color: '#8888AA', fontSize: 14, margin: '0 0 28px', lineHeight: 1.5 }}>{subtitle}</p>

      {/* Perks */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 32, flex: 1 }}>
        {perks.map(({ icon: Icon, text }) => (
          <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 28, height: 28, borderRadius: 8, background: `${perkColor}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Icon size={14} color={perkColor} />
            </div>
            <span style={{ color: '#CCCCDD', fontSize: 13, lineHeight: 1.4 }}>{text}</span>
          </div>
        ))}
      </div>

      {/* CTA */}
      <button
        onClick={onClick}
        style={{
          width: '100%', padding: '14px', background: ctaColor, border: 'none',
          borderRadius: 12, color: '#fff', fontSize: 15, fontWeight: 700,
          cursor: 'pointer', fontFamily: '"Space Grotesk", sans-serif',
          boxShadow: `0 0 20px ${ctaGlow}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          transition: 'opacity 0.2s',
        }}
        onMouseEnter={e => (e.currentTarget.style.opacity = '0.88')}
        onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
      >
        {ctaLabel} <ArrowRight size={16} />
      </button>

      <p style={{ textAlign: 'center', margin: '16px 0 0', color: '#8888AA', fontSize: 13 }}>
        {secondaryLabel}{' '}
        <span style={{ color: badgeColor, cursor: 'pointer', fontWeight: 600 }} onClick={onSecondary}>
          {secondaryLink}
        </span>
      </p>
    </div>
  )
}
