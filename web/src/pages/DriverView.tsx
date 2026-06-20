import { useState, useEffect, useCallback } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet'
import L from 'leaflet'
import { Power, DollarSign, Navigation, Star, Package, CheckCircle, X, RefreshCw } from 'lucide-react'
import api from '../services/api'
import { useAuthStore } from '../store/authStore'
import { useRideStore } from '../store/rideStore'

const makeIcon = (color: string, emoji: string) =>
  L.divIcon({
    className: '',
    html: `<div style="width:36px;height:36px;border-radius:50%;background:${color};border:3px solid #fff;display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 2px 10px rgba(0,0,0,0.5)">${emoji}</div>`,
    iconSize: [36, 36], iconAnchor: [18, 18],
  })

const driverIcon = makeIcon('#6C63FF', '🚗')
const stopIcon   = makeIcon('#F59E0B', '🛑')
const destIcon   = makeIcon('#00D4AA', '🏁')

const CARD: React.CSSProperties = {
  background: '#1A1A2E', border: '1px solid rgba(108,99,255,0.15)',
  borderRadius: 16, padding: 20, boxShadow: '0 0 15px rgba(108,99,255,0.08)',
}

const MOCK_ROUTE: [number, number][] = [
  [33.7215, 73.0617], [33.7001, 73.0694],
  [33.6759, 73.0622], [33.7294, 73.0931],
]

const MOCK_EARNINGS = { today: 2840, week: 17200, month: 68500, all_time: 215000 }

export default function DriverView() {
  const { profile, token } = useAuthStore()
  const { driverOnline, setDriverOnline } = useRideStore()

  const [requests, setRequests]         = useState<any[]>([])
  const [activeRide, setActiveRide]     = useState<any>(null)
  const [earnings, setEarnings]         = useState(MOCK_EARNINGS)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [refreshing, setRefreshing]     = useState(false)

  const loadRequests = useCallback(async () => {
    try {
      const r = await api.get('/driver/requests')
      setRequests(r.data || [])
    } catch { setRequests([]) }
  }, [])

  const loadActive = useCallback(async () => {
    try {
      const r = await api.get('/driver/active-ride')
      setActiveRide(r.data)
    } catch { setActiveRide(null) }
  }, [])

  const loadEarnings = useCallback(async () => {
    try {
      const r = await api.get('/driver/earnings')
      setEarnings(r.data)
    } catch {}
  }, [])

  useEffect(() => {
    if (token) {
      loadRequests()
      loadActive()
      loadEarnings()
    }
  }, [token])

  const refresh = async () => {
    setRefreshing(true)
    await Promise.all([loadRequests(), loadActive(), loadEarnings()])
    setRefreshing(false)
  }

  const toggleOnline = async () => {
    setActionLoading('online')
    try {
      if (driverOnline) {
        await api.post('/driver/go-offline')
      } else {
        await api.post('/driver/go-online')
      }
      setDriverOnline(!driverOnline)
    } catch {
      setDriverOnline(!driverOnline) // optimistic update even without auth
    } finally {
      setActionLoading(null)
    }
  }

  const acceptRide = async (rideId: string) => {
    setActionLoading(rideId)
    try {
      await api.post(`/driver/requests/${rideId}/accept`)
      setRequests(r => r.filter(x => x.id !== rideId))
      await loadActive()
    } catch { }
    setActionLoading(null)
  }

  const declineRide = async (rideId: string) => {
    setActionLoading(rideId + '_d')
    try {
      await api.post(`/driver/requests/${rideId}/decline`)
      setRequests(r => r.filter(x => x.id !== rideId))
    } catch { }
    setActionLoading(null)
  }

  const completeRide = async () => {
    if (!activeRide) return
    setActionLoading('complete')
    try {
      await api.post(`/driver/rides/${activeRide.id}/complete`)
      setActiveRide(null)
      loadEarnings()
    } catch { }
    setActionLoading(null)
  }

  // Combine API requests with mock data for demo
  const displayRequests = requests.length > 0 ? requests : [
    { id: 'demo1', pickup_address: 'F-7 Markaz', dropoff_address: 'Blue Area', pickup_lat: 33.7215, pickup_lng: 73.0617, dropoff_lat: 33.7294, dropoff_lng: 73.0931, ride_type: 'pool', distance_km: 5.5 },
    { id: 'demo2', pickup_address: 'Faizabad', dropoff_address: 'I-8 Markaz', pickup_lat: 33.7001, pickup_lng: 73.0694, dropoff_lat: 33.6759, dropoff_lng: 73.0622, ride_type: 'pool', distance_km: 3.0 },
  ]

  const earningsItems = [
    { label: 'Today', value: `₨ ${earnings.today?.toLocaleString() ?? 0}`, color: '#00D4AA' },
    { label: 'This Week', value: `₨ ${earnings.week?.toLocaleString() ?? 0}`, color: '#6C63FF' },
    { label: 'This Month', value: `₨ ${earnings.month?.toLocaleString() ?? 0}`, color: '#F59E0B' },
    { label: 'All Time', value: `₨ ${earnings.all_time?.toLocaleString() ?? 0}`, color: '#8888AA' },
  ]

  return (
    <div style={{ background: '#0F0F1A', minHeight: '100vh', padding: '24px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', display: 'grid', gridTemplateColumns: '380px 1fr', gap: 24, height: 'calc(100vh - 112px)' }}>

        {/* ── Left panel ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, overflowY: 'auto' }}>

          {/* Status card */}
          <div style={CARD}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div>
                <h1 style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 20, fontWeight: 700, color: '#fff', margin: 0 }}>Driver Mode</h1>
                {profile && <p style={{ color: '#8888AA', fontSize: 13, margin: '2px 0 0' }}>{profile.full_name}</p>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button onClick={refresh} disabled={refreshing} style={{ background: 'none', border: 'none', color: '#8888AA', cursor: 'pointer', padding: 4 }}>
                  <RefreshCw size={14} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
                </button>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: driverOnline ? 'rgba(0,212,170,0.12)' : 'rgba(255,107,107,0.12)',
                  border: `1px solid ${driverOnline ? 'rgba(0,212,170,0.3)' : 'rgba(255,107,107,0.3)'}`,
                  borderRadius: 20, padding: '4px 12px', fontSize: 13, fontWeight: 600,
                  color: driverOnline ? '#00D4AA' : '#FF6B6B',
                }}>
                  <div style={{ width: 7, height: 7, borderRadius: '50%', background: driverOnline ? '#00D4AA' : '#FF6B6B' }} />
                  {driverOnline ? 'Online' : 'Offline'}
                </div>
              </div>
            </div>
            <button
              onClick={toggleOnline}
              disabled={actionLoading === 'online'}
              style={{
                width: '100%',
                background: driverOnline ? 'rgba(255,107,107,0.12)' : 'rgba(0,212,170,0.12)',
                color: driverOnline ? '#FF6B6B' : '#00D4AA',
                border: `1px solid ${driverOnline ? 'rgba(255,107,107,0.35)' : 'rgba(0,212,170,0.35)'}`,
                borderRadius: 12, padding: '11px', fontSize: 14, fontWeight: 600,
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              }}
            >
              <Power size={16} />
              {driverOnline ? 'Go Offline' : 'Go Online'}
            </button>
          </div>

          {/* Active ride */}
          {activeRide && (
            <div style={{ ...CARD, border: '1px solid rgba(108,99,255,0.4)', background: 'rgba(108,99,255,0.06)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Navigation size={15} color="#6C63FF" />
                <span style={{ color: '#6C63FF', fontWeight: 700, fontSize: 14 }}>Active Ride</span>
                <span style={{
                  background: '#6C63FF22', color: '#6C63FF',
                  border: '1px solid #6C63FF44', borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 600,
                }}>{activeRide.status}</span>
              </div>
              <p style={{ color: '#fff', fontSize: 13, margin: '0 0 2px' }}>
                <span style={{ color: '#00D4AA' }}>↑</span> {activeRide.pickup_address}
              </p>
              <p style={{ color: '#fff', fontSize: 13, margin: '0 0 12px' }}>
                <span style={{ color: '#FF6B6B' }}>↓</span> {activeRide.dropoff_address}
              </p>
              <button
                onClick={completeRide}
                disabled={actionLoading === 'complete'}
                style={{ width: '100%', background: '#00D4AA', color: '#0F0F1A', border: 'none', borderRadius: 10, padding: '10px', fontSize: 14, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                <CheckCircle size={16} /> Complete Ride
              </button>
            </div>
          )}

          {/* Pending requests */}
          <div style={CARD}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Package size={15} color="#F59E0B" />
                <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontWeight: 600, color: '#fff', fontSize: 14 }}>
                  Ride Requests
                </span>
              </div>
              <span style={{ background: '#F59E0B22', color: '#F59E0B', border: '1px solid #F59E0B44', borderRadius: 10, padding: '2px 8px', fontSize: 12, fontWeight: 600 }}>
                {displayRequests.length}
              </span>
            </div>

            {!driverOnline && (
              <p style={{ color: '#555', fontSize: 13, textAlign: 'center', padding: '12px 0', margin: 0 }}>Go online to receive requests</p>
            )}

            {driverOnline && displayRequests.map((req) => (
              <div key={req.id} style={{
                background: '#0F0F1A', border: '1px solid rgba(245,158,11,0.2)',
                borderRadius: 12, padding: 14, marginBottom: 10,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div>
                    <p style={{ color: '#fff', fontSize: 13, fontWeight: 600, margin: '0 0 2px' }}>
                      {req.pickup_address || 'Pickup'} → {req.dropoff_address || 'Dropoff'}
                    </p>
                    <p style={{ color: '#8888AA', fontSize: 12, margin: 0 }}>
                      {req.ride_type === 'pool' ? '👥 Pool' : '👤 Solo'}
                      {req.distance_km ? ` · ${Number(req.distance_km).toFixed(1)} km` : ''}
                    </p>
                  </div>
                  <span style={{ background: '#6C63FF22', color: '#6C63FF', border: '1px solid #6C63FF44', borderRadius: 6, padding: '3px 8px', fontSize: 11, fontWeight: 600 }}>
                    ₨ {req.distance_km ? Math.round(50 + req.distance_km * 25) : '—'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    onClick={() => acceptRide(req.id)}
                    disabled={actionLoading === req.id}
                    style={{ flex: 1, background: '#00D4AA', color: '#0F0F1A', border: 'none', borderRadius: 8, padding: '8px', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                  >
                    <CheckCircle size={14} /> Accept
                  </button>
                  <button
                    onClick={() => declineRide(req.id)}
                    disabled={actionLoading === req.id + '_d'}
                    style={{ flex: 1, background: 'transparent', color: '#FF6B6B', border: '1px solid rgba(255,107,107,0.4)', borderRadius: 8, padding: '8px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                  >
                    <X size={14} /> Decline
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Current route */}
          {activeRide && (
            <div style={CARD}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <Navigation size={15} color="#6C63FF" />
                <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontWeight: 600, color: '#fff', fontSize: 14 }}>Current Route</span>
              </div>
              {[activeRide.pickup_address, activeRide.dropoff_address].map((stop, i, arr) => (
                <div key={stop} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div style={{
                      width: 26, height: 26, borderRadius: '50%',
                      background: i === 0 ? '#6C63FF' : '#00D4AA',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 700, color: i === 0 ? '#fff' : '#0F0F1A', flexShrink: 0,
                    }}>{i + 1}</div>
                    {i < arr.length - 1 && <div style={{ width: 2, height: 24, background: 'rgba(108,99,255,0.2)', margin: '3px 0' }} />}
                  </div>
                  <p style={{ color: '#fff', fontSize: 13, fontWeight: i === 0 ? 600 : 400, margin: '3px 0 0', paddingBottom: i < arr.length - 1 ? 8 : 0 }}>{stop}</p>
                </div>
              ))}
            </div>
          )}

          {/* Earnings */}
          <div style={{ ...CARD, border: '1px solid rgba(0,212,170,0.2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <DollarSign size={16} color="#00D4AA" />
              <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontWeight: 600, color: '#fff', fontSize: 14 }}>Earnings</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {earningsItems.map(item => (
                <div key={item.label} style={{ background: '#0F0F1A', borderRadius: 10, padding: '12px 14px' }}>
                  <p style={{ color: '#8888AA', fontSize: 11, margin: '0 0 4px' }}>{item.label}</p>
                  <p style={{ color: item.color, fontSize: 17, fontWeight: 700, fontFamily: '"Space Grotesk", sans-serif', margin: 0 }}>{item.value}</p>
                </div>
              ))}
            </div>
            {profile && (
              <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Star size={13} color="#F59E0B" fill="#F59E0B" />
                <span style={{ color: '#F59E0B', fontSize: 13, fontWeight: 600 }}>{profile.rating?.toFixed(1) ?? '5.0'}</span>
                <span style={{ color: '#8888AA', fontSize: 12 }}>driver rating · {profile.total_trips ?? 0} trips</span>
              </div>
            )}
          </div>
        </div>

        {/* ── Map panel ── */}
        <div style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(108,99,255,0.15)' }}>
          <MapContainer center={[33.7050, 73.0700]} zoom={13} style={{ height: '100%', width: '100%' }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap contributors' />
            <Polyline positions={MOCK_ROUTE} pathOptions={{ color: '#6C63FF', weight: 5, opacity: 0.9 }} />
            <Marker position={MOCK_ROUTE[0]} icon={driverIcon}><Popup><b>Your Location</b><br />F-7 Markaz</Popup></Marker>
            <Marker position={MOCK_ROUTE[1]} icon={stopIcon}><Popup><b>Stop 1</b><br />Faizabad — Pickup</Popup></Marker>
            <Marker position={MOCK_ROUTE[2]} icon={stopIcon}><Popup><b>Stop 2</b><br />I-8 Markaz — Drop</Popup></Marker>
            <Marker position={MOCK_ROUTE[MOCK_ROUTE.length - 1]} icon={destIcon}><Popup><b>Final</b><br />Blue Area</Popup></Marker>
          </MapContainer>
        </div>
      </div>
    </div>
  )
}
