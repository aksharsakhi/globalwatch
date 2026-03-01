import { create } from 'zustand'
import axios from 'axios'

export interface Satellite {
  id: string
  name: string
  latitude: number
  longitude: number
  altitude: number
  velocity?: number
  type: string
}

export interface Aircraft {
  id: string
  callsign: string
  country: string
  latitude: number
  longitude: number
  altitude: number
  velocity: number
  heading: number
  on_ground: boolean
  type: string
}

interface DataState {
  satellites: Satellite[]
  aircraft: Aircraft[]
  loading: boolean
  error: string | null
  lastUpdate: string | null
  fetchData: () => Promise<void>
}

const API_BASE = 'http://localhost:8000/api'

export const useDataStore = create<DataState>((set) => ({
  satellites: [],
  aircraft: [],
  loading: false,
  error: null,
  lastUpdate: null,
  
  fetchData: async () => {
    set({ loading: true, error: null })
    
    try {
      const [satRes, airRes] = await Promise.all([
        axios.get<Satellite[]>(`${API_BASE}/satellites`),
        axios.get<Aircraft[]>(`${API_BASE}/aircraft`)
      ])
      
      set({ 
        satellites: satRes.data || [],
        aircraft: airRes.data || [],
        loading: false, 
        lastUpdate: new Date().toISOString() 
      })
      
      console.log(`Loaded ${satRes.data?.length || 0} satellites, ${airRes.data?.length || 0} aircraft`)
    } catch (error: any) {
      console.error('Fetch error:', error)
      set({ 
        error: error.message || 'Failed to fetch data',
        loading: false 
      })
    }
  }
}))

// Legacy alias for backward compatibility
export const useSatelliteStore = useDataStore

// Auto-fetch on first import
if (typeof window !== 'undefined') {
  useDataStore.getState().fetchData()
  
  // Refresh every 5 minutes
  setInterval(() => {
    useDataStore.getState().fetchData()
  }, 5 * 60 * 1000)
}
