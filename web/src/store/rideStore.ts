import { create } from 'zustand'

export interface Ride {
  id: string
  passenger_id?: string
  driver_id?: string
  pickup_lat: number
  pickup_lng: number
  dropoff_lat: number
  dropoff_lng: number
  pickup_address: string
  dropoff_address: string
  ride_type: 'solo' | 'pool'
  status: 'searching' | 'matched' | 'scheduled' | 'driver_assigned' | 'en_route' | 'in_progress' | 'completed' | 'cancelled'
  fare?: number
  distance_km?: number
  duration_min?: number
  created_at: string
  // legacy compat
  rider_name?: string
}

export interface AlgoStep {
  step: number
  current_node: string
  visited: string[]
  distances: Record<string, number>
  description: string
}

interface RideStore {
  rides: Ride[]
  activeRide: Ride | null
  driverOnline: boolean
  algorithmSteps: AlgoStep[]
  setRides: (rides: Ride[]) => void
  setActiveRide: (ride: Ride | null) => void
  setDriverOnline: (online: boolean) => void
  setAlgorithmSteps: (steps: AlgoStep[]) => void
}

export const useRideStore = create<RideStore>((set) => ({
  rides: [],
  activeRide: null,
  driverOnline: false,
  algorithmSteps: [],
  setRides: (rides) => set({ rides }),
  setActiveRide: (activeRide) => set({ activeRide }),
  setDriverOnline: (driverOnline) => set({ driverOnline }),
  setAlgorithmSteps: (algorithmSteps) => set({ algorithmSteps }),
}))
