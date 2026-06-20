import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet'
import L from 'leaflet'
import { MapPin, Navigation, Search, DollarSign, CheckCircle, Clock, Users } from 'lucide-react'
import api from '../services/api'
import { useAuthStore } from '../store/authStore'

const makeIcon = (color: string, emoji: string) =>
  L.divIcon({
    className: '',
    html: `<div style="width:36px;height:36px;border-radius:50%;background:${color};border:3px solid #fff;display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 2px 10px rgba(0,0,0,0.5)">${emoji}</div>`,
    iconSize: [36, 36], iconAnchor: [18, 18],
  })

const pickupIcon  = makeIcon('#00D4AA', '📍')
const dropoffIcon = makeIcon('#FF6B6B', '🏁')
const driverIcon  = makeIcon('#6C63FF', '🚗')

// Pakistani city locations
const LOCATIONS = [
  { id: 'F7_Markaz',         display: 'F-7 Markaz',           lat: 33.7215, lng: 73.0617 },
  { id: 'Blue_Area',         display: 'Blue Area',             lat: 33.7294, lng: 73.0931 },
  { id: 'G6_Markaz',         display: 'G-6 Markaz',           lat: 33.7225, lng: 73.0892 },
  { id: 'Centaurus',         display: 'Centaurus Mall',        lat: 33.7177, lng: 73.0711 },
  { id: 'Faizabad',          display: 'Faizabad',              lat: 33.7001, lng: 73.0694 },
  { id: 'Pak_Secretariat',   display: 'Pak Secretariat',       lat: 33.7295, lng: 73.0975 },
  { id: 'E11_Markaz',        display: 'E-11 Markaz',          lat: 33.7443, lng: 73.0197 },
  { id: 'I8_Markaz',         display: 'I-8 Markaz',           lat: 33.6759, lng: 73.0622 },
  { id: 'Golra_More',        display: 'Golra More',            lat: 33.6656, lng: 72.9911 },
  { id: 'Rawalpindi_Saddar', display: 'Rawalpindi Saddar',     lat: 33.5973, lng: 73.0479 },
  { id: 'Kacheri_Chowk',    display: 'Kacheri Chowk',         lat: 33.5978, lng: 73.0567 },
  { id: 'DHA_Phase2',        display: 'DHA Phase 2',          lat: 33.5545, lng: 73.1230 },
  { id: 'Bahria_Gate1',      display: 'Bahria Town Gate 1',   lat: 33.5281, lng: 73.1918 },
  { id: 'Gulberg_Green',     display: 'Gulberg Green',         lat: 33.5756, lng: 72.9878 },
  { id: 'New_Airport',       display: 'New Islamabad Airport', lat: 33.5526, lng: 72.8266 },
]

// Haversine — matches backend exactly
function haversine(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
}

function calcFare(dist: number, rideType: 'solo'|'pool', poolSize = 1) {
  const duration = dist / 30 * 60
  const raw = 50 + dist * 25 + duration * 3
  const discount = rideType === 'pool' ? (poolSize >= 3 ? 0.40 : 0.25) : 0
  const fare = raw * (1 - discount)
  return { fare: Math.round(fare), discount: discount * 100, dist: Math.round(dist * 10) / 10, duration: Math.round(duration) }
}

const CARD: React.CSSProperties = {
  background: '#1A1A2E', border: '1px solid rgba(108,99,255,0.15)',
  borderRadius: 16, padding: 20, boxShadow: '0 0 15px rgba(108,99,255,0.08)',
}

const SELECT: React.CSSProperties = {
  width: '100%', padding: '12px 12px 12px 36px',
  background: '#0F0F1A', border: '1px solid rgba(108,99,255,0.2)',
  borderRadius: 10, color: '#fff', fontSize: 14, outline: 'none',
  appearance: 'none', cursor: 'pointer',
}

const STATUS_STEPS = ['Finding Pool', 'Matched', 'Driver En Route', 'Arriving Soon', 'In Progress']

const MOCK_NEARBY = [
  { id: 1, name: 'Kamran Ali',  rating: 4.9, eta: '3 min', pos: [33.7230, 73.0580] as [number, number] },
  { id: 2, name: 'Bilal Ahmed', rating: 4.8, eta: '5 min', pos: [33.7180, 73.0650] as [number, number] },
  { id: 3, name: 'Zubair Khan', rating: 4.7, eta: '7 min', pos: [33.7270, 73.0760] as [number, number] },
]

export default function RiderView() {
  const { profile, token } = useAuthStore()

  const [pickupId, setPickupId]   = useState('F7_Markaz')
  const [dropoffId, setDropoffId] = useState('Blue_Area')
  const [rideType, setRideType]   = useState<'solo'|'pool'>('pool')
  const [status, setStatus]       = useState<number | null>(null)
  const [loading, setLoading]     = useState(false)
  const [rideId, setRideId]       = useState<string | null>(null)
  const [matchInfo, setMatchInfo] = useState<any>(null)
  const [nearbyDrivers, setNearbyDrivers] = useState(MOCK_NEARBY)

  const pickup  = LOCATIONS.find(l => l.id === pickupId)!
  const dropoff = LOCATIONS.find(l => l.id === dropoffId)!
  const fare    = pickup && dropoff && pickup.id !== dropoff.id
    ? calcFare(haversine(pickup.lat, pickup.lng, dropoff.lat, dropoff.lng), rideType)
    : null

  // Fetch nearby drivers
  useEffect(() => {
    if (!pickup) return
    api.get(`/driver/nearby?lat=${pickup.lat}&lng=${pickup.lng}&radius_km=5`)
      .then(r => {
        if (r.data?.length) setNearbyDrivers(r.data.slice(0, 3).map((d: any, i: number) => ({
          id: d.id, name: d.full_name || 'Driver', rating: d.rating || 4.8, eta: `${(i+1)*2+1} min`,
          pos: [d.current_lat || pickup.lat + 0.005 * (i+1), d.current_lng || pickup.lng + 0.003 * i] as [number, number],
        })))
      })
      .catch(() => {}) // keep mocks on error
  }, [pickupId])

  const bookRide = async () => {
    if (!pickup || !dropoff || pickup.id === dropoff.id) return
    setLoading(true)
    setMatchInfo(null)
    try {
      if (token) {
        const res = await api.post('/rides/request', {
          pickup_lat: pickup.lat, pickup_lng: pickup.lng,
          dropoff_lat: dropoff.lat, dropoff_lng: dropoff.lng,
          pickup_address: pickup.display, dropoff_address: dropoff.display,
          ride_type: rideType,
        })
        setRideId(res.data.ride?.id)
        setMatchInfo(res.data.match_info)
      }
      setStatus(0)
      setTimeout(() => setStatus(1), 1400)
      setTimeout(() => setStatus(2), 3000)
      setTimeout(() => setStatus(3), 5000)
    } catch {
      // Demo fallback without auth
      setStatus(0)
      setTimeout(() => setStatus(1), 1400)
      setTimeout(() => setStatus(2), 3000)
    } finally {
      setLoading(false)
    }
  }

  const cancelRide = async () => {
    if (rideId && token) {
      await api.delete(`/rides/${rideId}/cancel`).catch(() => {})
    }
    setStatus(null)
    setRideId(null)
    setMatchInfo(null)
  }

  const routeLine: [number, number][] = pickup && dropoff
    ? [[pickup.lat, pickup.lng], [dropoff.lat, dropoff.lng]]
    : []

  return (
    <div style={{ background: '#0F0F1A', minHeight: '100vh', padding: '24px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', display: 'grid', gridTemplateColumns: '360px 1fr', gap: 24, height: 'calc(100vh - 112px)' }}>

        {/* ── Left panel ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, overflowY: 'auto' }}>
          <div>
            <h1 style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 24, fontWeight: 700, color: '#fff', margin: '0 0 4px' }}>Book a Ride</h1>
            <p style={{ color: '#8888AA', fontSize: 14, margin: 0 }}>
              {profile ? `Hi ${profile.full_name.split(' ')[0]} 👋` : 'Find riders heading your way'}
            </p>
          </div>

          {/* Route card */}
          <div style={CARD}>
            {/* Pickup */}
            <label style={{ color: '#8888AA', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#00D4AA' }} /> Pickup
            </label>
            <div style={{ position: 'relative', marginBottom: 4 }}>
              <MapPin size={14} color="#00D4AA" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', zIndex: 1 }} />
              <select value={pickupId} onChange={e => setPickupId(e.target.value)} style={SELECT}>
                {LOCATIONS.map(l => <option key={l.id} value={l.id} style={{ background: '#0F0F1A' }}>{l.display}</option>)}
              </select>
            </div>

            {/* Connector */}
            <div style={{ paddingLeft: 10, marginBottom: 4 }}>
              <div style={{ width: 2, height: 20, background: 'linear-gradient(#00D4AA, #FF6B6B)', borderRadius: 1 }} />
            </div>

            {/* Dropoff */}
            <label style={{ color: '#8888AA', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#FF6B6B' }} /> Drop-off
            </label>
            <div style={{ position: 'relative', marginBottom: 16 }}>
              <Navigation size={14} color="#FF6B6B" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', zIndex: 1 }} />
              <select value={dropoffId} onChange={e => setDropoffId(e.target.value)} style={SELECT}>
                {LOCATIONS.map(l => <option key={l.id} value={l.id} style={{ background: '#0F0F1A' }}>{l.display}</option>)}
              </select>
            </div>

            {/* Ride type */}
            <div style={{ display: 'flex', background: '#0F0F1A', borderRadius: 10, padding: 3, marginBottom: 16, border: '1px solid rgba(108,99,255,0.15)' }}>
              {(['pool', 'solo'] as const).map(t => (
                <button key={t} onClick={() => setRideType(t)} style={{
                  flex: 1, padding: '9px', border: 'none', cursor: 'pointer', borderRadius: 8,
                  background: rideType === t ? '#6C63FF' : 'transparent',
                  color: rideType === t ? '#fff' : '#8888AA',
                  fontWeight: 600, fontSize: 13, transition: 'all 0.2s',
                }}>
                  {t === 'pool' ? '👥 Pool' : '👤 Solo'}
                </button>
              ))}
            </div>

            <button
              onClick={status !== null ? cancelRide : bookRide}
              disabled={loading || pickup?.id === dropoff?.id}
              style={{
                width: '100%', background: status !== null ? 'rgba(255,107,107,0.15)' : loading ? '#333' : '#6C63FF',
                color: status !== null ? '#FF6B6B' : '#fff',
                border: status !== null ? '1px solid rgba(255,107,107,0.4)' : 'none',
                borderRadius: 12, padding: '13px', fontSize: 15, fontWeight: 600,
                cursor: (loading || pickup?.id === dropoff?.id) ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                boxShadow: status !== null || loading ? 'none' : '0 0 20px rgba(108,99,255,0.4)',
              }}
            >
              <Search size={16} />
              {loading ? 'Requesting...' : status !== null ? 'Cancel Ride' : 'Book Ride'}
            </button>
          </div>

          {/* Fare card */}
          {fare && (
            <div style={{ ...CARD, border: '1px solid rgba(0,212,170,0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <DollarSign size={16} color="#00D4AA" />
                <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontWeight: 600, color: '#fff', fontSize: 14 }}>Fare Estimate</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <div>
                  <p style={{ color: '#8888AA', fontSize: 12, margin: '0 0 2px' }}>{rideType === 'pool' ? 'Pool Ride' : 'Solo Ride'}</p>
                  <p style={{ color: '#00D4AA', fontSize: 28, fontWeight: 700, fontFamily: '"Space Grotesk", sans-serif', margin: 0 }}>
                    ₨ {fare.fare}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ color: '#8888AA', fontSize: 12, margin: '0 0 2px' }}>{fare.dist} km · {fare.duration} min</p>
                  {fare.discount > 0 && (
                    <p style={{ color: '#00D4AA', fontSize: 12, margin: 0 }}>Save {fare.discount}% with pool</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Match info */}
          {matchInfo && (
            <div style={{ ...CARD, border: '1px solid rgba(0,212,170,0.3)', background: 'rgba(0,212,170,0.06)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Users size={16} color="#00D4AA" />
                <span style={{ color: '#00D4AA', fontWeight: 600, fontSize: 14 }}>Pool Match Found!</span>
              </div>
              <p style={{ color: '#8888AA', fontSize: 13, margin: 0 }}>
                {matchInfo.group_size} riders · Save {matchInfo.savings_percent?.toFixed(0)}%
              </p>
            </div>
          )}

          {/* Status */}
          {status !== null && (
            <div style={CARD}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <Clock size={16} color="#6C63FF" />
                <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontWeight: 600, color: '#fff', fontSize: 14 }}>Ride Status</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {STATUS_STEPS.map((step, i) => (
                  <div key={step} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 26, height: 26, borderRadius: '50%',
                      background: i < status ? '#00D4AA' : i === status ? '#6C63FF' : '#0F0F1A',
                      border: `2px solid ${i <= status ? (i < status ? '#00D4AA' : '#6C63FF') : '#333'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                      {i < status
                        ? <CheckCircle size={13} color="#0F0F1A" />
                        : <span style={{ color: '#fff', fontSize: 10, fontWeight: 700 }}>{i + 1}</span>}
                    </div>
                    <span style={{ color: i <= status ? '#fff' : '#555', fontSize: 13, fontWeight: i === status ? 600 : 400 }}>
                      {step}
                      {i === status && <span style={{ color: '#6C63FF', marginLeft: 8, fontSize: 11 }}>● live</span>}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Nearby drivers */}
          <div style={CARD}>
            <p style={{ color: '#8888AA', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, margin: '0 0 12px' }}>Nearby Drivers</p>
            {nearbyDrivers.map((d) => (
              <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(108,99,255,0.07)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#6C63FF22', border: '2px solid #6C63FF44', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>🚗</div>
                  <div>
                    <p style={{ color: '#fff', fontSize: 13, fontWeight: 500, margin: 0 }}>{d.name}</p>
                    <p style={{ color: '#F59E0B', fontSize: 12, margin: 0 }}>★ {d.rating}</p>
                  </div>
                </div>
                <span style={{ color: '#00D4AA', fontSize: 13, fontWeight: 600 }}>{d.eta}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Map panel ── */}
        <div style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(108,99,255,0.15)' }}>
          <MapContainer
            center={pickup ? [pickup.lat, pickup.lng] : [33.7, 73.05]}
            zoom={12}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; OpenStreetMap contributors'
            />
            {pickup && dropoff && pickup.id !== dropoff.id && (
              <Polyline positions={routeLine} pathOptions={{ color: '#6C63FF', weight: 4, opacity: 0.85, dashArray: '8 4' }} />
            )}
            {pickup && (
              <Marker position={[pickup.lat, pickup.lng]} icon={pickupIcon}>
                <Popup><b>Pickup:</b> {pickup.display}</Popup>
              </Marker>
            )}
            {dropoff && dropoff.id !== pickupId && (
              <Marker position={[dropoff.lat, dropoff.lng]} icon={dropoffIcon}>
                <Popup><b>Drop-off:</b> {dropoff.display}</Popup>
              </Marker>
            )}
            {nearbyDrivers.map(d => (
              <Marker key={d.id} position={d.pos} icon={driverIcon}>
                <Popup><b>{d.name}</b><br />★ {d.rating} · ETA {d.eta}</Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>
    </div>
  )
}
