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
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-dark-600">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
          Active Satellites
        </h2>
        <p className="text-xs text-gray-500 mt-1">{satellites.length} objects tracked</p>
      </div>
      
      {/* Selected satellite info */}
      {selectedSatellite && (
        <div className="p-4 border-b border-dark-600">
          <div className="p-3 bg-dark-700 rounded-lg border border-orange-500/30">
            <h3 className="font-medium text-white mb-2 flex items-center gap-2">
              <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
              {selectedSatellite.name}
            </h3>
            <div className="text-xs text-gray-400 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-gray-500">Latitude</span>
                <span>{selectedSatellite.latitude.toFixed(4)}°</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Longitude</span>
                <span>{selectedSatellite.longitude.toFixed(4)}°</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Altitude</span>
                <span>{selectedSatellite.altitude.toFixed(1)} km</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Velocity</span>
                <span>{selectedSatellite.velocity?.toFixed(2) || 'N/A'} km/s</span>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Satellite list */}
      <div className="flex-1 overflow-y-auto p-4">
        {sortedSatellites.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <div className="text-3xl mb-2">📡</div>
            <p>Loading satellites...</p>
          </div>
        ) : (
          <div className="space-y-2">
            {sortedSatellites.map((sat) => (
              <button
                key={sat.id}
                onClick={() => onSelect(sat.id)}
                className={`w-full text-left p-3 rounded-lg transition-all ${
                  sat.id === selectedId
                    ? 'bg-orange-500/20 border border-orange-500/50'
                    : 'bg-dark-700 hover:bg-dark-600 border border-transparent'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white truncate max-w-[180px]">
                    {sat.name}
                  </span>
                  <span className={`w-2 h-2 rounded-full shrink-0 ${
                    sat.id === selectedId ? 'bg-cyan-400' : 'bg-orange-500'
                  }`} />
                </div>
                <div className="text-xs text-gray-500 mt-1 flex justify-between">
                  <span>NORAD: {sat.id}</span>
                  <span>{(sat.altitude / 1000).toFixed(0)} km</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
