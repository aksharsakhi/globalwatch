import { create } from 'zustand'
import axios from 'axios'

export interface Satellite {
  id: string
  name: string
  latitude: number
  longitude: number
  altitude: number // km
  velocity?: number // km/s
  tle?: {
    line1: string
    line2: string
  }
}

interface SatelliteState {
  satellites: Satellite[]
  loading: boolean
  error: string | null
  lastUpdate: string | null
  fetchSatellites: () => Promise<void>
}

// Fallback: Fetch TLE directly from CelesTrak if backend not available
async function fetchTLEFromCelesTrak(): Promise<Satellite[]> {
  const response = await axios.get('https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle')
  const data = response.data as string
  const lines = data.split('\n')
  
  const satellites: Satellite[] = []
  
  // Parse TLE format: Name, Line1, Line2
  for (let i = 0; i < lines.length - 2; i += 3) {
    const name = lines[i].trim()
    const line1 = lines[i + 1]?.trim()
    const line2 = lines[i + 2]?.trim()
    
    if (!name || !line1 || !line2) continue
    if (!line1.startsWith('1 ') || !line2.startsWith('2 ')) continue
    
    // Extract satellite number from line 1
    const satId = line1.substring(2, 7).trim()
    
    // Parse orbital elements from TLE line 2
    // Format: 2 NNNNNC YYYY.AA BBBB.BB CCCCCC DDDDDDD EEEEE.E FFFFF.F GGGGGGG HHHH.H
    const inclination = parseFloat(line2.substring(8, 16))
    const raan = parseFloat(line2.substring(17, 25))
    const eccentricity = parseFloat('0.' + line2.substring(26, 33))
    const argPerigee = parseFloat(line2.substring(34, 42))
    const meanAnomaly = parseFloat(line2.substring(43, 51))
    const meanMotion = parseFloat(line2.substring(52, 63))
    
    // Semi-major axis calculation (simplified)
    const mu = 398600.4418 // Earth's gravitational parameter (km³/s²)
    const n = meanMotion * (2 * Math.PI) / 86400 // mean motion in rad/s
    const a = Math.pow(mu / (n * n), 1/3) // semi-major axis in km
    
    // Approximate altitude
    const altitude = a - 6371 // Earth radius in km
    
    // Simplified position calculation (would need proper SGP4 for accuracy)
    // For now, use a placeholder based on orbital elements
    const phase = meanAnomaly * (Math.PI / 180)
    const lat = Math.sin(phase) * inclination
    const lon = (raan + argPerigee + meanAnomaly) % 360 - 180
    
    satellites.push({
      id: satId || `sat-${i}`,
      name: name,
      latitude: lat,
      longitude: lon,
      altitude: altitude,
      velocity: Math.sqrt(mu / a),
      tle: { line1, line2 }
    })
  }
  
  return satellites.slice(0, 100) // Limit to first 100 for performance
}

export const useSatelliteStore = create<SatelliteState>((set) => ({
  satellites: [],
  loading: false,
  error: null,
  lastUpdate: null,
  
  fetchSatellites: async () => {
    set({ loading: true, error: null })
    
    try {
      // Try backend first, fallback to CelesTrak directly
      let satellites: Satellite[]
      
      try {
        const response = await axios.get('/api/satellites')
        satellites = response.data
      } catch {
        console.log('Backend not available, fetching directly from CelesTrak...')
        satellites = await fetchTLEFromCelesTrak()
      }
      
      set({ 
        satellites, 
        loading: false, 
        lastUpdate: new Date().toISOString() 
      })
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to fetch satellites',
        loading: false 
      })
    }
  }
}))

// Auto-fetch on mount
if (typeof window !== 'undefined') {
  useSatelliteStore.getState().fetchSatellites()
  
  // Refresh every 2 hours (TLE update frequency)
  setInterval(() => {
    useSatelliteStore.getState().fetchSatellites()
  }, 2 * 60 * 60 * 1000)
}
