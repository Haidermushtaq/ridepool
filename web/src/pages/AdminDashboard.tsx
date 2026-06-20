import { useState, useEffect } from 'react'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from 'recharts'
import { Car, Users, Shuffle, Route, DollarSign, RefreshCw } from 'lucide-react'
import api from '../services/api'

const HOURLY_RIDES = [
  { h: '6', rides: 18 }, { h: '7', rides: 35 }, { h: '8', rides: 52 },
  { h: '9', rides: 47 }, { h: '10', rides: 38 }, { h: '11', rides: 40 },
  { h: '12', rides: 43 }, { h: '13', rides: 39 }, { h: '14', rides: 34 },
  { h: '15', rides: 37 }, { h: '16', rides: 45 }, { h: '17', rides: 58 },
  { h: '18', rides: 62 }, { h: '19', rides: 54 }, { h: '20', rides: 41 },
]

const POOL_DIST = [
  { size: 'Solo', count: 120 },
  { size: '2 riders', count: 185 },
  { size: '3 riders', count: 97 },
]

const STATUS_COLOR: Record<string, string> = {
  searching: '#F59E0B',
  matched: '#00D4AA',
  driver_assigned: '#6C63FF',
  en_route: '#6C63FF',
  in_progress: '#6C63FF',
  completed: '#8888AA',
  cancelled: '#FF6B6B',
  // legacy
  pending: '#F59E0B',
  active: '#6C63FF',
}

const cardStyle: React.CSSProperties = {
  background: '#1A1A2E',
  border: '1px solid rgba(108,99,255,0.15)',
  borderRadius: 16,
  padding: 24,
  boxShadow: '0 0 15px rgba(108,99,255,0.08)',
}

const DEFAULT_STATS = {
  total_rides: 0, completed_rides: 0, active_rides: 0,
  total_users: 0, total_drivers: 0, online_drivers: 0, total_revenue: 0,
}

export default function AdminDashboard() {
  const [stats, setStats]           = useState(DEFAULT_STATS)
  const [rides, setRides]           = useState<any[]>([])
  const [poolResult, setPoolResult] = useState<any>(null)
  const [loading, setLoading]       = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const loadData = async () => {
    // Try new admin stats endpoint, fall back to computing from rides list
    try {
      const r = await api.get('/admin/stats')
      setStats(r.data)
    } catch {
      // fallback: try rides list from old endpoint
      try {
        const r = await api.get('/rides/')
        const rs = r.data as any[]
        setStats(s => ({
          ...s,
          total_rides: rs.length,
          completed_rides: rs.filter(x => x.status === 'completed').length,
          active_rides: rs.filter(x => ['in_progress', 'en_route', 'driver_assigned'].includes(x.status)).length,
        }))
      } catch {}
    }

    try {
      const r = await api.get('/admin/rides')
      setRides(r.data?.rides ?? r.data ?? [])
    } catch {
      try {
        const r = await api.get('/rides/')
        setRides(r.data ?? [])
      } catch { setRides([]) }
    }
  }

  useEffect(() => { loadData() }, [])

  const refresh = async () => {
    setRefreshing(true)
    await loadData()
    setRefreshing(false)
  }

  const runMatching = async () => {
    setLoading(true)
    try {
      const r = await api.post('/matching/pool')
      setPoolResult(r.data)
      await loadData()
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    { label: 'Total Rides', value: stats.total_rides || rides.length, icon: Car, color: '#6C63FF' },
    { label: 'Online Drivers', value: stats.online_drivers, icon: Users, color: '#00D4AA' },
    { label: 'Rides Pooled', value: poolResult?.rides_pooled ?? stats.completed_rides, icon: Shuffle, color: '#6C63FF' },
    { label: 'Revenue (₨)', value: stats.total_revenue ? `${(stats.total_revenue / 1000).toFixed(0)}k` : '—', icon: DollarSign, color: '#00D4AA' },
  ]

  return (
    <div style={{ background: '#0F0F1A', minHeight: '100vh', padding: '32px 24px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 28, fontWeight: 700, color: '#fff', margin: 0 }}>
              Admin Dashboard
            </h1>
            <p style={{ color: '#8888AA', margin: '4px 0 0', fontSize: 14 }}>
              <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: '#00D4AA', marginRight: 8 }} />
              Live platform overview
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button
              onClick={refresh}
              disabled={refreshing}
              style={{ background: 'transparent', color: '#8888AA', border: '1px solid rgba(136,136,170,0.3)', borderRadius: 10, padding: '10px 16px', fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <RefreshCw size={15} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
              Refresh
            </button>
            <button
              onClick={runMatching}
              disabled={loading}
              style={{ background: '#6C63FF', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 20px', fontSize: 14, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 8, opacity: loading ? 0.7 : 1 }}
            >
              <Shuffle size={16} />
              {loading ? 'Running...' : 'Run Pool Matching'}
            </button>
          </div>
        </div>

        {/* Match banner */}
        {poolResult && (
          <div style={{ background: 'rgba(0,212,170,0.08)', border: '1px solid rgba(0,212,170,0.3)', borderRadius: 12, padding: '12px 20px', marginBottom: 24, color: '#00D4AA', fontSize: 14 }}>
            Matching complete — <b>{poolResult.groups_formed}</b> groups formed, <b>{poolResult.rides_pooled}</b> rides pooled from {poolResult.total_searching} searching.
            {poolResult.groups?.some((g: any) => g.savings_percent > 0) && (
              <span> · Avg savings {Math.round(poolResult.groups.reduce((a: number, g: any) => a + g.savings_percent, 0) / poolResult.groups.length)}%</span>
            )}
          </div>
        )}

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20, marginBottom: 28 }}>
          {statCards.map((s) => {
            const Icon = s.icon
            return (
              <div key={s.label} style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <p style={{ color: '#8888AA', fontSize: 13, margin: '0 0 8px' }}>{s.label}</p>
                    <p style={{ color: s.color, fontSize: 32, fontWeight: 700, fontFamily: '"Space Grotesk", sans-serif', margin: 0 }}>
                      {s.value}
                    </p>
                  </div>
                  <div style={{ background: `${s.color}20`, borderRadius: 10, padding: 10 }}>
                    <Icon size={20} color={s.color} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Additional stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 28 }}>
          {[
            { label: 'Total Users', value: stats.total_users, color: '#6C63FF' },
            { label: 'Total Drivers', value: stats.total_drivers, color: '#00D4AA' },
            { label: 'Active Rides', value: stats.active_rides, color: '#F59E0B' },
          ].map(s => (
            <div key={s.label} style={{ ...cardStyle, padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#8888AA', fontSize: 14 }}>{s.label}</span>
              <span style={{ color: s.color, fontSize: 24, fontWeight: 700, fontFamily: '"Space Grotesk", sans-serif' }}>{s.value}</span>
            </div>
          ))}
        </div>

        {/* Charts */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 28 }}>
          <div style={cardStyle}>
            <h3 style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 16, fontWeight: 600, color: '#fff', margin: '0 0 20px' }}>
              Rides Per Hour (Today)
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={HOURLY_RIDES}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
                <XAxis dataKey="h" tick={{ fill: '#8888AA', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#8888AA', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1A1A2E', border: '1px solid #6C63FF44', borderRadius: 8, color: '#fff' }} labelStyle={{ color: '#8888AA' }} />
                <Line type="monotone" dataKey="rides" stroke="#6C63FF" strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: '#6C63FF', stroke: '#0F0F1A', strokeWidth: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div style={cardStyle}>
            <h3 style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 16, fontWeight: 600, color: '#fff', margin: '0 0 20px' }}>
              Pool Size Distribution
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={POOL_DIST} barSize={48}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" vertical={false} />
                <XAxis dataKey="size" tick={{ fill: '#8888AA', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#8888AA', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1A1A2E', border: '1px solid #00D4AA44', borderRadius: 8, color: '#fff' }} />
                <Bar dataKey="count" fill="#00D4AA" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Ride queue */}
        <div style={cardStyle}>
          <h3 style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 16, fontWeight: 600, color: '#fff', margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Route size={18} color="#6C63FF" />
            Live Ride Queue
            <span style={{ background: '#6C63FF22', color: '#6C63FF', border: '1px solid #6C63FF44', borderRadius: 10, padding: '2px 8px', fontSize: 12, fontWeight: 600, marginLeft: 4 }}>
              {rides.length}
            </span>
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(108,99,255,0.15)' }}>
                  {['ID', 'Rider / Type', 'Pickup', 'Dropoff', 'Status', 'Fare', 'Time'].map(h => (
                    <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: '#8888AA', fontWeight: 500, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rides.map((ride, i) => (
                  <tr key={ride.id} style={{ borderBottom: '1px solid rgba(108,99,255,0.07)', background: i % 2 === 0 ? 'transparent' : 'rgba(108,99,255,0.02)' }}>
                    <td style={{ padding: '11px 14px', color: '#8888AA', fontFamily: 'monospace', fontSize: 11 }}>#{String(ride.id).slice(0, 6)}</td>
                    <td style={{ padding: '11px 14px', color: '#fff', fontWeight: 500 }}>
                      {ride.rider_name || ride.passenger_id?.slice(0, 8) || '—'}
                      <span style={{ display: 'block', color: '#555', fontSize: 11 }}>{ride.ride_type || 'solo'}</span>
                    </td>
                    <td style={{ padding: '11px 14px', color: '#8888AA', fontSize: 12, maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ride.pickup_address || '—'}</td>
                    <td style={{ padding: '11px 14px', color: '#8888AA', fontSize: 12, maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ride.dropoff_address || '—'}</td>
                    <td style={{ padding: '11px 14px' }}>
                      <span style={{ background: `${STATUS_COLOR[ride.status] || '#8888AA'}20`, color: STATUS_COLOR[ride.status] || '#8888AA', border: `1px solid ${STATUS_COLOR[ride.status] || '#8888AA'}40`, borderRadius: 6, padding: '3px 8px', fontSize: 11, fontWeight: 600 }}>
                        {ride.status}
                      </span>
                    </td>
                    <td style={{ padding: '11px 14px', color: '#00D4AA', fontSize: 12, fontWeight: 600 }}>
                      {ride.fare ? `₨ ${Math.round(ride.fare)}` : '—'}
                    </td>
                    <td style={{ padding: '11px 14px', color: '#8888AA', fontSize: 11 }}>
                      {ride.created_at ? new Date(ride.created_at).toLocaleTimeString() : '—'}
                    </td>
                  </tr>
                ))}
                {rides.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ padding: '28px', textAlign: 'center', color: '#555' }}>
                      No rides yet — start backend with <code style={{ background: '#0F0F1A', padding: '2px 6px', borderRadius: 4, color: '#8888AA' }}>uvicorn main:app --reload</code>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
