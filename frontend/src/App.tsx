import { useState, Suspense } from 'react'
import Globe from './components/Globe'
import SatellitePanel from './components/SatellitePanel'
import { useSatelliteStore } from './hooks/useSatellites'
import './App.css'

function App() {
  const [selectedSatellite, setSelectedSatellite] = useState<string | null>(null)
  const { satellites, loading, error, lastUpdate } = useSatelliteStore()
  
  return (
    <div className="w-full h-full bg-dark-900 flex flex-col">
      {/* Header */}
      <header className="h-14 bg-dark-800 border-b border-dark-600 flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-orange to-accent-amber flex items-center justify-center">
            <span className="text-lg">🌍</span>
          </div>
          <h1 className="text-lg font-semibold text-white">GlobalWatch</h1>
          <span className="text-xs text-gray-500">v0.1.0</span>
        </div>
        
        <div className="flex items-center gap-4 text-sm text-gray-400">
          {loading && <span className="animate-pulse">Loading satellites...</span>}
          {error && <span className="text-red-400">Error: {error}</span>}
          {lastUpdate && !loading && (
            <span className="text-xs">
              Updated: {new Date(lastUpdate).toLocaleTimeString()}
            </span>
          )}
          <span className="px-2 py-1 bg-dark-700 rounded text-xs">
            {satellites.length} satellites
          </span>
        </div>
      </header>
      
      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Globe */}
        <main className="flex-1 relative">
          <Suspense fallback={
            <div className="w-full h-full flex items-center justify-center">
              <div className="text-gray-400">Loading 3D globe...</div>
            </div>
          }>
            <Globe 
              satellites={satellites} 
              selectedId={selectedSatellite}
              onSelect={setSelectedSatellite}
            />
          </Suspense>
        </main>
        
        {/* Side Panel */}
        <aside className="w-80 bg-dark-800 border-l border-dark-600 overflow-y-auto">
          <SatellitePanel 
            satellites={satellites}
            selectedId={selectedSatellite}
            onSelect={setSelectedSatellite}
          />
        </aside>
      </div>
    </div>
  )
}

export default App
