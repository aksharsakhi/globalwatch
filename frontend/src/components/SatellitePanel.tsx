import { useMemo } from 'react'
import type { Satellite } from '../hooks/useSatellites'

interface SatellitePanelProps {
  satellites: Satellite[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export default function SatellitePanel({ satellites, selectedId, onSelect }: SatellitePanelProps) {
  const sortedSatellites = useMemo(() => {
    return [...satellites].sort((a, b) => a.name.localeCompare(b.name))
  }, [satellites])
  
  const selectedSatellite = useMemo(() => {
    return satellites.find(s => s.id === selectedId)
  }, [satellites, selectedId])
  
  return (
    <div className="p-4">
      <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
        Active Satellites
      </h2>
      
      {/* Selected satellite info */}
      {selectedSatellite && (
        <div className="mb-4 p-3 bg-dark-700 rounded-lg border border-accent-orange/30">
          <h3 className="font-medium text-white mb-2">{selectedSatellite.name}</h3>
          <div className="text-xs text-gray-400 space-y-1">
            <p>📍 Lat: {selectedSatellite.latitude.toFixed(4)}°</p>
            <p>📍 Lon: {selectedSatellite.longitude.toFixed(4)}°</p>
            <p>🛰️ Alt: {selectedSatellite.altitude.toFixed(1)} km</p>
            <p>⚡ Velocity: {selectedSatellite.velocity?.toFixed(2) || 'N/A'} km/s</p>
          </div>
        </div>
      )}
      
      {/* Satellite list */}
      <div className="space-y-2 max-h-[calc(100vh-200px)] overflow-y-auto">
        {sortedSatellites.map((sat) => (
          <button
            key={sat.id}
            onClick={() => onSelect(sat.id)}
            className={`w-full text-left p-3 rounded-lg transition-colors ${
              sat.id === selectedId
                ? 'bg-accent-orange/20 border border-accent-orange/50'
                : 'bg-dark-700 hover:bg-dark-600 border border-transparent'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-white truncate">
                {sat.name}
              </span>
              <span className={`w-2 h-2 rounded-full ${
                sat.id === selectedId ? 'bg-accent-cyan' : 'bg-accent-orange'
              }`} />
            </div>
            <div className="text-xs text-gray-500 mt-1">
              Alt: {(sat.altitude / 1000).toFixed(0)} km
            </div>
          </button>
        ))}
      </div>
      
      {satellites.length === 0 && (
        <div className="text-center text-gray-500 py-8">
          No satellites loaded
        </div>
      )}
    </div>
  )
}
