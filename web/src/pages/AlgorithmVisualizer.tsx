import { useState, useEffect, useRef, useCallback } from 'react'
import { Play, Pause, SkipForward, RotateCcw, Zap, Route, Users } from 'lucide-react'
import api from '../services/api'

// ── Types ─────────────────────────────────────────────────────────────────────
interface CityNode  { id: string; display: string; lat: number; lng: number }
interface GraphEdge { from: string; to: string; weight: number }
interface AlgoStep  { step: number; current_node: string; visited: string[]; distances: Record<string, number>; description: string }
interface DijkResult { path: string[]; total_distance: number; steps: AlgoStep[] }
interface MatchGroup { passenger_ids: string[]; size: number; savings_percent: number; rides: any[] }

// ── Pakistani city SVG positions (pre-computed from lat/lng, slightly adjusted for clarity) ──
const NODE_POS: Record<string, { x: number; y: number }> = {
  E11_Markaz:        { x: 120, y: 44 },
  Golra_More:        { x: 164, y: 168 },
  New_Airport:       { x: 44,  y: 330 },
  Gulberg_Green:     { x: 160, y: 320 },
  F7_Markaz:         { x: 298, y: 76 },
  Centaurus:         { x: 318, y: 100 },
  Faizabad:          { x: 316, y: 136 },
  I8_Markaz:         { x: 300, y: 196 },
  Kacheri_Chowk:     { x: 294, y: 310 },
  Rawalpindi_Saddar: { x: 272, y: 290 },
  G6_Markaz:         { x: 390, y: 82 },
  Blue_Area:         { x: 408, y: 60 },
  Pak_Secretariat:   { x: 430, y: 58 },
  DHA_Phase2:        { x: 448, y: 340 },
  Bahria_Gate1:      { x: 548, y: 404 },
}

const SHORT: Record<string, string> = {
  E11_Markaz: 'E-11', Golra_More: 'Golra', New_Airport: 'Airport',
  Gulberg_Green: 'Gulberg', F7_Markaz: 'F-7', Centaurus: 'Centaurus',
  Faizabad: 'Faizabad', I8_Markaz: 'I-8', Kacheri_Chowk: 'Kacheri',
  Rawalpindi_Saddar: 'Rwp Saddar', G6_Markaz: 'G-6', Blue_Area: 'Blue Area',
  Pak_Secretariat: 'Secretariat', DHA_Phase2: 'DHA', Bahria_Gate1: 'Bahria',
}

const CARD: React.CSSProperties = {
  background: '#1A1A2E', border: '1px solid rgba(108,99,255,0.15)',
  borderRadius: 16, padding: 24, boxShadow: '0 0 15px rgba(108,99,255,0.08)',
}

const TAB_LABELS = [
  { id: 'dijkstra', label: "Dijkstra's Algorithm", icon: Zap },
  { id: 'matching', label: 'Greedy Pool Matching', icon: Users },
  { id: 'dp',       label: 'DP Route Optimizer',   icon: Route },
]

// ── Colour helpers ─────────────────────────────────────────────────────────────
function nodeColor(id: string, step: AlgoStep | null, path: string[], target: string) {
  if (!step) return { fill: '#1A1A2E', stroke: '#444466', text: '#8888AA' }
  if (id === step.current_node)            return { fill: '#F59E0B', stroke: '#F59E0B', text: '#000' }
  if (path.includes(id))                   return { fill: '#6C63FF', stroke: '#6C63FF', text: '#fff' }
  if (id === target && path.length > 0)   return { fill: '#00D4AA', stroke: '#00D4AA', text: '#0F0F1A' }
  if (step.visited.includes(id))           return { fill: '#00D4AA33', stroke: '#00D4AA', text: '#00D4AA' }
  return { fill: '#1A1A2E', stroke: '#333355', text: '#555' }
}

// ── Graph SVG ─────────────────────────────────────────────────────────────────
function CityGraphSVG({
  nodes, edges, step, path, start, target,
  onNodeClick,
}: {
  nodes: CityNode[]; edges: GraphEdge[];
  step: AlgoStep | null; path: string[];
  start: string; target: string;
  onNodeClick: (id: string) => void;
}) {
  const pathEdges = new Set<string>()
  for (let i = 0; i < path.length - 1; i++) {
    pathEdges.add([path[i], path[i+1]].sort().join('|'))
    pathEdges.add([path[i+1], path[i]].sort().join('|'))
  }

  return (
    <svg viewBox="0 0 600 450" style={{ width: '100%', maxHeight: 420, display: 'block' }}>
      {/* Edges */}
      {edges.map((e, i) => {
        const a = NODE_POS[e.from], b = NODE_POS[e.to]
        if (!a || !b) return null
        const isPath = pathEdges.has([e.from, e.to].sort().join('|'))
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
        return (
          <g key={i}>
            <line
              x1={a.x} y1={a.y} x2={b.x} y2={b.y}
              stroke={isPath ? '#6C63FF' : '#1e1e38'}
              strokeWidth={isPath ? 3 : 1.5}
              opacity={isPath ? 1 : 0.6}
            />
            {/* Weight label — only on short edges to avoid clutter */}
            {Math.hypot(b.x - a.x, b.y - a.y) < 160 && (
              <>
                <rect x={mx - 10} y={my - 8} width={20} height={14} rx={3} fill="#0F0F1A" opacity={0.85} />
                <text x={mx} y={my + 4} fill={isPath ? '#6C63FF' : '#555577'} fontSize={9} textAnchor="middle" fontFamily="monospace" fontWeight={600}>
                  {e.weight}
                </text>
              </>
            )}
          </g>
        )
      })}

      {/* Nodes */}
      {nodes.map((n) => {
        const pos = NODE_POS[n.id]
        if (!pos) return null
        const c = nodeColor(n.id, step, path, target)
        const isStart  = n.id === start
        const isTarget = n.id === target
        return (
          <g key={n.id} onClick={() => onNodeClick(n.id)} style={{ cursor: 'pointer' }}>
            {/* glow ring for start/target */}
            {(isStart || isTarget) && (
              <circle cx={pos.x} cy={pos.y} r={22} fill="none"
                stroke={isStart ? '#6C63FF' : '#00D4AA'} strokeWidth={1.5} opacity={0.4} />
            )}
            <circle cx={pos.x} cy={pos.y} r={15} fill={c.fill} stroke={c.stroke} strokeWidth={2} style={{ transition: 'all 0.3s' }} />
            {/* Node letter */}
            <text x={pos.x} y={pos.y + 4} fill={c.text} fontSize={9} textAnchor="middle" fontFamily="monospace" fontWeight={700} style={{ pointerEvents: 'none' }}>
              {n.id.slice(0, 2)}
            </text>
            {/* Label below */}
            <text x={pos.x} y={pos.y + 28} fill={c.stroke === '#333355' ? '#444' : c.stroke} fontSize={8} textAnchor="middle" fontFamily="Inter, sans-serif" style={{ pointerEvents: 'none' }}>
              {SHORT[n.id] ?? n.id}
            </text>
            {/* Start / Target badges */}
            {isStart && (
              <text x={pos.x} y={pos.y - 20} fill="#6C63FF" fontSize={8} textAnchor="middle" fontWeight={700}>START</text>
            )}
            {isTarget && !isStart && (
              <text x={pos.x} y={pos.y - 20} fill="#00D4AA" fontSize={8} textAnchor="middle" fontWeight={700}>TARGET</text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

// ── Distance table ─────────────────────────────────────────────────────────────
function DistTable({ nodes, step }: { nodes: CityNode[]; step: AlgoStep | null }) {
  const dist = step?.distances ?? {}
  return (
    <div style={{ fontFamily: 'monospace', fontSize: 12, overflowY: 'auto', maxHeight: 320 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 56px 64px', gap: 0 }}>
        {['Node', 'Dist', 'Status'].map(h => (
          <div key={h} style={{ color: '#8888AA', fontSize: 10, padding: '5px 8px', borderBottom: '1px solid #6C63FF22', textTransform: 'uppercase', letterSpacing: 1 }}>{h}</div>
        ))}
        {nodes.map((n) => {
          const d = dist[n.id]
          const vis = step?.visited.includes(n.id)
          const cur = step?.current_node === n.id
          const textColor = cur ? '#F59E0B' : vis ? '#00D4AA' : '#555'
          return [
            <div key={`${n.id}-l`} style={{ padding: '4px 8px', color: textColor, borderBottom: '1px solid #ffffff05', fontWeight: cur ? 700 : 400, fontSize: 11 }}>{SHORT[n.id]}</div>,
            <div key={`${n.id}-d`} style={{ padding: '4px 8px', color: textColor, borderBottom: '1px solid #ffffff05' }}>
              {d === undefined || d === -1 ? '∞' : d.toFixed(1)}
            </div>,
            <div key={`${n.id}-s`} style={{ padding: '4px 8px', borderBottom: '1px solid #ffffff05' }}>
              {cur ? <span style={{ background: '#F59E0B22', color: '#F59E0B', borderRadius: 3, padding: '1px 5px', fontSize: 9 }}>now</span>
                : vis ? <span style={{ background: '#00D4AA22', color: '#00D4AA', borderRadius: 3, padding: '1px 5px', fontSize: 9 }}>done</span>
                : <span style={{ color: '#333' }}>—</span>}
            </div>,
          ]
        })}
      </div>
    </div>
  )
}

// ── Matching section ──────────────────────────────────────────────────────────
function MatchingDemo() {
  const [data, setData]     = useState<{ requests: any[]; groups: MatchGroup[]; total_requests: number } | null>(null)
  const [loading, setLoading] = useState(false)

  const run = async () => {
    setLoading(true)
    try {
      const r = await api.post('/algorithm/matching-demo')
      setData(r.data)
    } finally { setLoading(false) }
  }

  useEffect(() => { run() }, [])

  const GROUP_COLORS = ['#6C63FF', '#00D4AA', '#F59E0B', '#FF6B6B']

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 18, fontWeight: 700, color: '#fff', margin: 0 }}>
            Greedy Pool Matching
          </h2>
          <p style={{ color: '#8888AA', fontSize: 13, margin: '4px 0 0' }}>
            Group rides where pickup distance &lt;3 km AND bearing difference &lt;45°, max 3 riders
          </p>
        </div>
        <button onClick={run} disabled={loading} style={{ background: '#6C63FF', color: '#fff', border: 'none', borderRadius: 10, padding: '9px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          {loading ? 'Running...' : 'Re-run'}
        </button>
      </div>

      {data && (
        <>
          {/* Summary */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
            {[
              { label: 'Total Requests', value: data.total_requests, color: '#8888AA' },
              { label: 'Groups Formed', value: data.groups.length, color: '#6C63FF' },
              { label: 'Rides Pooled', value: data.groups.filter(g => g.size > 1).reduce((a, g) => a + g.size, 0), color: '#00D4AA' },
            ].map(s => (
              <div key={s.label} style={{ background: '#0F0F1A', borderRadius: 12, padding: '14px 16px', textAlign: 'center', border: '1px solid rgba(108,99,255,0.1)' }}>
                <p style={{ color: '#8888AA', fontSize: 12, margin: '0 0 6px' }}>{s.label}</p>
                <p style={{ color: s.color, fontSize: 28, fontWeight: 700, fontFamily: '"Space Grotesk", sans-serif', margin: 0 }}>{s.value}</p>
              </div>
            ))}
          </div>

          {/* Requests grid */}
          <div>
            <p style={{ color: '#8888AA', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, margin: '0 0 10px' }}>Input Ride Requests</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
              {data.requests.map((r: any) => {
                const groupIdx = data.groups.findIndex(g => g.passenger_ids.includes(r.id))
                const color = groupIdx >= 0 ? GROUP_COLORS[groupIdx % GROUP_COLORS.length] : '#555'
                return (
                  <div key={r.id} style={{ background: '#0F0F1A', border: `1px solid ${color}44`, borderRadius: 10, padding: '10px 14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ color: '#fff', fontWeight: 600, fontSize: 13 }}>Rider {r.id}</span>
                      <span style={{ background: `${color}22`, color, border: `1px solid ${color}44`, borderRadius: 6, padding: '2px 7px', fontSize: 11, fontWeight: 600 }}>
                        G{groupIdx + 1}
                      </span>
                    </div>
                    <p style={{ color: '#8888AA', fontSize: 11, margin: 0, fontFamily: 'monospace' }}>
                      ↑ {r.pickup_lat.toFixed(3)}, {r.pickup_lng.toFixed(3)}
                    </p>
                    <p style={{ color: '#8888AA', fontSize: 11, margin: '2px 0 0', fontFamily: 'monospace' }}>
                      ↓ {r.dropoff_lat.toFixed(3)}, {r.dropoff_lng.toFixed(3)}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Groups */}
          <div>
            <p style={{ color: '#8888AA', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, margin: '0 0 10px' }}>Matched Groups (Output)</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {data.groups.map((g, gi) => {
                const color = GROUP_COLORS[gi % GROUP_COLORS.length]
                return (
                  <div key={gi} style={{ background: '#0F0F1A', border: `1px solid ${color}33`, borderRadius: 12, padding: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 28, height: 28, borderRadius: '50%', background: `${color}22`, border: `2px solid ${color}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color }}>
                          {gi + 1}
                        </div>
                        <div>
                          <p style={{ color: '#fff', fontSize: 14, fontWeight: 600, margin: 0 }}>
                            {g.size === 1 ? 'Solo Ride' : `Pool — ${g.size} Riders`}
                          </p>
                          <p style={{ color: '#8888AA', fontSize: 12, margin: 0 }}>
                            Riders: {g.passenger_ids.join(', ')}
                          </p>
                        </div>
                      </div>
                      {g.savings_percent > 0 && (
                        <div style={{ textAlign: 'right' }}>
                          <p style={{ color: '#8888AA', fontSize: 11, margin: '0 0 2px' }}>Savings</p>
                          <p style={{ color: '#00D4AA', fontSize: 18, fontWeight: 700, fontFamily: '"Space Grotesk", sans-serif', margin: 0 }}>
                            {g.savings_percent.toFixed(0)}%
                          </p>
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {g.rides.map((r: any) => (
                        <div key={r.id} style={{ background: '#1A1A2E', borderRadius: 8, padding: '6px 10px', fontSize: 11 }}>
                          <span style={{ color }}>↑</span> <span style={{ color: '#8888AA', fontFamily: 'monospace' }}>{r.pickup_lat.toFixed(3)}</span>
                          <span style={{ color: '#333' }}> → </span>
                          <span style={{ color: '#FF6B6B' }}>↓</span> <span style={{ color: '#8888AA', fontFamily: 'monospace' }}>{r.dropoff_lat.toFixed(3)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Algorithm explanation */}
          <div style={{ background: 'rgba(108,99,255,0.06)', border: '1px solid rgba(108,99,255,0.2)', borderRadius: 12, padding: '14px 18px', fontSize: 13, color: '#8888AA', lineHeight: 1.7 }}>
            <span style={{ color: '#6C63FF', fontWeight: 600 }}>Algorithm:</span> O(n²) greedy scan.
            For each unmatched ride <em>i</em>, scan all <em>j &gt; i</em> — add to group if{' '}
            <code style={{ background: '#0F0F1A', padding: '1px 5px', borderRadius: 3 }}>haversine(pickup_i, pickup_j) &lt; 3 km</code> AND{' '}
            <code style={{ background: '#0F0F1A', padding: '1px 5px', borderRadius: 3 }}>|bearing_i − bearing_j| &lt; 45°</code>.
            Max 3 riders per group.
          </div>
        </>
      )}
    </div>
  )
}

// ── DP section ────────────────────────────────────────────────────────────────
function DPDemo() {
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    api.get('/algorithm/dp-demo').then(r => setData(r.data)).catch(() => {})
  }, [])

  if (!data) return <p style={{ color: '#8888AA', fontSize: 14 }}>Loading DP demo...</p>

  const result = data.result
  const stops  = data.stops

  const TYPE_COLOR: Record<string, string> = { pickup: '#00D4AA', dropoff: '#FF6B6B' }
  const P_COLOR: Record<string, string> = { p1: '#6C63FF', p2: '#F59E0B', p3: '#00D4AA' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h2 style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 18, fontWeight: 700, color: '#fff', margin: 0 }}>
          Bitmask DP Route Optimizer
        </h2>
        <p style={{ color: '#8888AA', fontSize: 13, margin: '4px 0 0' }}>
          Finds optimal stop order with precedence constraint: dropoff must come after pickup for each passenger
        </p>
      </div>

      {/* Method badge */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <span style={{ background: result.method === 'bitmask_dp' ? '#6C63FF22' : '#F59E0B22', color: result.method === 'bitmask_dp' ? '#6C63FF' : '#F59E0B', border: `1px solid ${result.method === 'bitmask_dp' ? '#6C63FF44' : '#F59E0B44'}`, borderRadius: 8, padding: '4px 12px', fontSize: 12, fontWeight: 600 }}>
          {result.method === 'bitmask_dp' ? '⚡ Bitmask DP — exact (n ≤ 8)' : '🔍 Nearest Neighbor — greedy (n > 8)'}
        </span>
        <span style={{ color: '#8888AA', fontSize: 13 }}>{stops.length} stops</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Input stops */}
        <div>
          <p style={{ color: '#8888AA', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, margin: '0 0 10px' }}>
            Pool Stops (Input) — Naive Order
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {stops.map((s: any, i: number) => (
              <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#0F0F1A', borderRadius: 10, padding: '10px 14px', border: `1px solid ${P_COLOR[s.passenger_id] ?? '#333'}22` }}>
                <div style={{ width: 26, height: 26, borderRadius: '50%', background: `${TYPE_COLOR[s.type]}22`, border: `2px solid ${TYPE_COLOR[s.type]}66`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: TYPE_COLOR[s.type], flexShrink: 0 }}>
                  {i + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ color: '#fff', fontSize: 13, fontWeight: 600, margin: 0 }}>
                    <span style={{ color: P_COLOR[s.passenger_id] ?? '#fff', marginRight: 6 }}>{s.passenger_id?.toUpperCase()}</span>
                    {s.type === 'pickup' ? '↑ Pickup' : '↓ Dropoff'}
                  </p>
                  <p style={{ color: '#8888AA', fontSize: 11, margin: 0, fontFamily: 'monospace' }}>
                    {s.lat.toFixed(4)}, {s.lng.toFixed(4)}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, background: '#0F0F1A', borderRadius: 10, padding: '10px 14px', display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#8888AA', fontSize: 13 }}>Naive distance</span>
            <span style={{ color: '#8888AA', fontSize: 16, fontWeight: 700, fontFamily: '"Space Grotesk", sans-serif' }}>
              {result.naive_distance?.toFixed(2)} km
            </span>
          </div>
        </div>

        {/* Optimal order */}
        <div>
          <p style={{ color: '#8888AA', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, margin: '0 0 10px' }}>
            Optimal Visit Order (DP Output)
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {result.optimized_order.map((s: any, i: number) => (
              <div key={s.id}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#0F0F1A', borderRadius: 10, padding: '10px 14px', border: `1px solid ${TYPE_COLOR[s.type]}22` }}>
                  <div style={{ width: 26, height: 26, borderRadius: '50%', background: `${TYPE_COLOR[s.type]}22`, border: `2px solid ${TYPE_COLOR[s.type]}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: TYPE_COLOR[s.type], flexShrink: 0 }}>
                    {i + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ color: '#fff', fontSize: 13, fontWeight: 600, margin: 0 }}>
                      <span style={{ color: P_COLOR[s.passenger_id] ?? '#fff', marginRight: 6 }}>{s.passenger_id?.toUpperCase()}</span>
                      {s.type === 'pickup' ? '↑ Pickup' : '↓ Dropoff'}
                    </p>
                  </div>
                  {i < result.optimized_order.length - 1 && result.segment_distances?.[i] != null && (
                    <span style={{ color: '#6C63FF', fontSize: 12, fontFamily: 'monospace', fontWeight: 600 }}>
                      {result.segment_distances[i].toFixed(2)} km
                    </span>
                  )}
                </div>
                {i < result.optimized_order.length - 1 && (
                  <div style={{ paddingLeft: 22, height: 14, display: 'flex', alignItems: 'center' }}>
                    <div style={{ width: 2, height: '100%', background: 'rgba(108,99,255,0.25)', margin: '0 12px' }} />
                  </div>
                )}
              </div>
            ))}
          </div>

          <div style={{ marginTop: 12, background: 'rgba(0,212,170,0.08)', border: '1px solid rgba(0,212,170,0.25)', borderRadius: 10, padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#8888AA', fontSize: 13 }}>Optimized distance</span>
            <span style={{ color: '#00D4AA', fontSize: 22, fontWeight: 700, fontFamily: '"Space Grotesk", sans-serif' }}>
              {result.optimized_distance?.toFixed(2)} km
            </span>
          </div>

          {result.savings_percent > 0 && (
            <div style={{ marginTop: 10, background: 'rgba(108,99,255,0.08)', border: '1px solid rgba(108,99,255,0.2)', borderRadius: 10, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#8888AA', fontSize: 13 }}>Route savings</span>
              <span style={{ color: '#6C63FF', fontSize: 20, fontWeight: 700, fontFamily: '"Space Grotesk", sans-serif' }}>
                {result.savings_percent.toFixed(1)}%
              </span>
            </div>
          )}
        </div>
      </div>

      <div style={{ background: 'rgba(108,99,255,0.06)', border: '1px solid rgba(108,99,255,0.2)', borderRadius: 12, padding: '14px 18px', fontSize: 13, color: '#8888AA', lineHeight: 1.7 }}>
        <span style={{ color: '#6C63FF', fontWeight: 600 }}>Complexity:</span> O(2ⁿ · n²) bitmask DP for n ≤ 8 stops.
        State: <code style={{ background: '#0F0F1A', padding: '1px 5px', borderRadius: 3 }}>dp[mask][last]</code> = min distance to visit all stops in <em>mask</em>, ending at <em>last</em>.
        Precedence constraint: dropoff for passenger P is only reachable if P's pickup bit is set in <em>mask</em>.
        For n={stops.length}: {Math.pow(2, stops.length)} × {stops.length} = {Math.pow(2, stops.length) * stops.length} sub-problems.
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function AlgorithmVisualizer() {
  const [tab, setTab]       = useState('dijkstra')
  const [graph, setGraph]   = useState<{ nodes: CityNode[]; edges: GraphEdge[] } | null>(null)
  const [start, setStart]   = useState('F7_Markaz')
  const [target, setTarget] = useState('New_Airport')
  const [result, setResult] = useState<DijkResult | null>(null)
  const [currentStep, setCurrentStep] = useState(0)
  const [playing, setPlaying]         = useState(false)
  const [speed, setSpeed]             = useState(700)
  const [running, setRunning]         = useState(false)
  const [error, setError]             = useState<string | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Load graph
  useEffect(() => {
    api.get('/algorithm/demo-graph')
      .then(r => setGraph({ nodes: r.data.nodes, edges: r.data.edges }))
      .catch(() => setError('Backend not running — start with: uvicorn main:app --reload --port 8000'))
  }, [])

  // Play timer
  const stopInterval = useCallback(() => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null }
  }, [])

  useEffect(() => {
    stopInterval()
    if (!playing || !result) return
    intervalRef.current = setInterval(() => {
      setCurrentStep(p => {
        if (p >= result.steps.length - 1) { setPlaying(false); return p }
        return p + 1
      })
    }, speed)
    return stopInterval
  }, [playing, speed, result, stopInterval])

  const runDijkstra = async () => {
    setRunning(true)
    setResult(null)
    setCurrentStep(0)
    setPlaying(false)
    try {
      const r = await api.post('/algorithm/dijkstra', { start_node: start, target_node: target })
      setResult(r.data)
      setError(null)
    } catch (e) {
      setError('Failed to run — is backend running?')
    } finally {
      setRunning(false)
    }
  }

  const reset = () => { stopInterval(); setPlaying(false); setCurrentStep(0) }
  const step  = result ? (result.steps[currentStep] ?? null) : null
  const nodes = graph?.nodes ?? []
  const edges = graph?.edges ?? []
  const totalSteps = result?.steps.length ?? 0
  const done  = result && currentStep === totalSteps - 1
  const path  = (done && result) ? result.path : []

  const handleNodeClick = (id: string) => {
    if (!result) {
      if (id === start) return
      setTarget(id)
    }
  }

  return (
    <div style={{ background: '#0F0F1A', minHeight: '100vh', padding: '24px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(108,99,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={20} color="#6C63FF" />
            </div>
            <h1 style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 26, fontWeight: 700, color: '#fff', margin: 0 }}>
              Algorithm Visualizer
            </h1>
          </div>
          <p style={{ color: '#8888AA', margin: 0, fontSize: 14 }}>
            Interactive visualizations of Dijkstra's shortest path, greedy ride matching, and bitmask DP route optimization on real Islamabad city data.
          </p>
        </div>

        {error && (
          <div style={{ background: 'rgba(255,107,107,0.1)', border: '1px solid rgba(255,107,107,0.3)', borderRadius: 12, padding: '12px 20px', color: '#FF6B6B', fontSize: 13, marginBottom: 20, fontFamily: 'monospace' }}>
            {error}
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, background: '#1A1A2E', borderRadius: 12, padding: 4, marginBottom: 24, border: '1px solid rgba(108,99,255,0.15)', width: 'fit-content' }}>
          {TAB_LABELS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '9px 18px', border: 'none', cursor: 'pointer', borderRadius: 10,
              background: tab === id ? '#6C63FF' : 'transparent',
              color: tab === id ? '#fff' : '#8888AA',
              fontWeight: 600, fontSize: 13, transition: 'all 0.2s',
            }}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>

        {/* ── Dijkstra tab ── */}
        {tab === 'dijkstra' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 24 }}>
            {/* Graph + controls */}
            <div style={CARD}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <h2 style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 18, fontWeight: 700, color: '#fff', margin: 0 }}>
                    Dijkstra's Algorithm — Islamabad City Graph
                  </h2>
                  <p style={{ color: '#8888AA', fontSize: 12, margin: '4px 0 0' }}>
                    15 Pakistani city nodes · 23 road edges · Click a node to set target
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  {/* Node selectors */}
                  {[{ label: 'Start', val: start, set: setStart, color: '#6C63FF' },
                    { label: 'Target', val: target, set: setTarget, color: '#00D4AA' }].map(s => (
                    <div key={s.label} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ color: s.color, fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>{s.label}</span>
                      <select
                        value={s.val}
                        onChange={e => { s.set(e.target.value); reset() }}
                        style={{ background: '#0F0F1A', border: `1px solid ${s.color}44`, borderRadius: 8, color: '#fff', padding: '6px 10px', fontSize: 12, cursor: 'pointer', outline: 'none' }}
                      >
                        {nodes.map(n => <option key={n.id} value={n.id} style={{ background: '#0F0F1A' }}>{SHORT[n.id] ?? n.id}</option>)}
                      </select>
                    </div>
                  ))}
                  <button onClick={reset} style={{ background: 'rgba(136,136,170,0.1)', border: '1px solid rgba(136,136,170,0.2)', borderRadius: 8, padding: '8px 12px', color: '#8888AA', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, alignSelf: 'flex-end' }}>
                    <RotateCcw size={13} /> Reset
                  </button>
                </div>
              </div>

              {/* Run / Play controls */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
                <button
                  onClick={runDijkstra}
                  disabled={running || !graph}
                  style={{ background: running ? '#333' : '#6C63FF', border: 'none', borderRadius: 8, padding: '8px 18px', color: '#fff', cursor: running ? 'not-allowed' : 'pointer', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <Zap size={14} /> {running ? 'Running...' : 'Run Dijkstra'}
                </button>
                <button
                  onClick={() => setPlaying(p => !p)}
                  disabled={!result || currentStep >= totalSteps - 1}
                  style={{ background: playing ? 'rgba(255,107,107,0.15)' : 'rgba(108,99,255,0.15)', border: `1px solid ${playing ? 'rgba(255,107,107,0.3)' : 'rgba(108,99,255,0.3)'}`, borderRadius: 8, padding: '8px 14px', color: playing ? '#FF6B6B' : '#6C63FF', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, opacity: (!result || currentStep >= totalSteps - 1) ? 0.4 : 1 }}
                >
                  {playing ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Play</>}
                </button>
                <button
                  onClick={() => result && setCurrentStep(p => Math.min(p + 1, totalSteps - 1))}
                  disabled={!result || currentStep >= totalSteps - 1}
                  style={{ background: 'rgba(108,99,255,0.1)', border: '1px solid rgba(108,99,255,0.2)', borderRadius: 8, padding: '8px 12px', color: '#6C63FF', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, opacity: (!result || currentStep >= totalSteps - 1) ? 0.4 : 1 }}
                >
                  <SkipForward size={13} /> Next
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 8 }}>
                  <span style={{ color: '#8888AA', fontSize: 11 }}>Speed</span>
                  <input type="range" min={100} max={1500} step={100} value={1600 - speed} onChange={e => setSpeed(1600 - Number(e.target.value))} style={{ width: 80, accentColor: '#6C63FF' }} />
                  <span style={{ color: '#6C63FF', fontSize: 11, fontFamily: 'monospace' }}>{(speed / 1000).toFixed(1)}s</span>
                </div>
              </div>

              {/* Progress bar */}
              {totalSteps > 0 && (
                <div style={{ height: 3, background: '#0F0F1A', borderRadius: 2, marginBottom: 16, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${((currentStep + 1) / totalSteps) * 100}%`, background: 'linear-gradient(90deg, #6C63FF, #00D4AA)', borderRadius: 2, transition: 'width 0.3s' }} />
                </div>
              )}

              {/* SVG */}
              {graph ? (
                <CityGraphSVG nodes={nodes} edges={edges} step={step} path={path} start={start} target={target} onNodeClick={handleNodeClick} />
              ) : (
                <div style={{ height: 420, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#555', fontSize: 14 }}>
                  {error ? 'No graph data' : 'Loading city graph...'}
                </div>
              )}

              {/* Legend */}
              <div style={{ display: 'flex', gap: 18, marginTop: 14, flexWrap: 'wrap' }}>
                {[
                  { color: '#F59E0B', label: 'Current node' },
                  { color: '#00D4AA', label: 'Visited' },
                  { color: '#6C63FF', label: 'Shortest path' },
                  { color: '#333355', label: 'Unvisited' },
                ].map(l => (
                  <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#8888AA' }}>
                    <svg width={14} height={14}><circle cx={7} cy={7} r={6} fill={l.color} /></svg>
                    {l.label}
                  </div>
                ))}
              </div>
            </div>

            {/* Right panel */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Step info */}
              <div style={CARD}>
                <h3 style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 14, fontWeight: 700, color: '#fff', margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 7 }}>
                  <span>📋</span> Step Info
                  {totalSteps > 0 && <span style={{ color: '#8888AA', fontWeight: 400, fontSize: 12 }}>{currentStep + 1}/{totalSteps}</span>}
                </h3>

                {step ? (
                  <>
                    <div style={{ background: '#0F0F1A', borderRadius: 8, padding: '10px 12px', marginBottom: 12, fontSize: 12, lineHeight: 1.6 }}>
                      <p style={{ color: '#8888AA', margin: '0 0 4px', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 }}>Description</p>
                      <p style={{ color: '#fff', margin: 0 }}>{step.description}</p>
                    </div>
                    <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
                      <div style={{ flex: 1, background: '#0F0F1A', borderRadius: 8, padding: '8px 10px', textAlign: 'center' }}>
                        <p style={{ color: '#8888AA', fontSize: 10, margin: '0 0 2px' }}>Current</p>
                        <p style={{ color: '#F59E0B', fontSize: 13, fontWeight: 700, margin: 0, fontFamily: 'monospace' }}>{SHORT[step.current_node]}</p>
                      </div>
                      <div style={{ flex: 1, background: '#0F0F1A', borderRadius: 8, padding: '8px 10px', textAlign: 'center' }}>
                        <p style={{ color: '#8888AA', fontSize: 10, margin: '0 0 2px' }}>Visited</p>
                        <p style={{ color: '#00D4AA', fontSize: 13, fontWeight: 700, margin: 0 }}>{step.visited.length}</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <p style={{ color: '#555', fontSize: 13 }}>Select nodes and click Run Dijkstra</p>
                )}

                {done && result && result.path.length > 0 && (
                  <div style={{ background: 'rgba(0,212,170,0.08)', border: '1px solid rgba(0,212,170,0.3)', borderRadius: 8, padding: '12px 14px' }}>
                    <p style={{ color: '#00D4AA', fontWeight: 700, fontSize: 13, margin: '0 0 8px' }}>Shortest Path Found</p>
                    <p style={{ color: '#8888AA', fontSize: 12, margin: '0 0 4px' }}>
                      {result.path.map(n => SHORT[n] ?? n).join(' → ')}
                    </p>
                    <p style={{ color: '#00D4AA', fontSize: 18, fontWeight: 700, fontFamily: '"Space Grotesk", sans-serif', margin: 0 }}>
                      {result.total_distance} km
                    </p>
                  </div>
                )}

                {done && result && result.path.length === 0 && (
                  <div style={{ background: 'rgba(255,107,107,0.08)', border: '1px solid rgba(255,107,107,0.3)', borderRadius: 8, padding: '10px 12px', color: '#FF6B6B', fontSize: 13 }}>
                    No path exists between these nodes
                  </div>
                )}
              </div>

              {/* Distance table */}
              <div style={{ ...CARD, flex: 1 }}>
                <h3 style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: 14, fontWeight: 700, color: '#fff', margin: '0 0 12px' }}>📊 Distances</h3>
                {graph ? <DistTable nodes={nodes} step={step} /> : <p style={{ color: '#555', fontSize: 13 }}>Loading...</p>}
              </div>
            </div>
          </div>
        )}

        {/* ── Matching tab ── */}
        {tab === 'matching' && (
          <div style={CARD}><MatchingDemo /></div>
        )}

        {/* ── DP tab ── */}
        {tab === 'dp' && (
          <div style={CARD}><DPDemo /></div>
        )}
      </div>
    </div>
  )
}
