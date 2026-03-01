import { useState, useEffect, Suspense } from 'react'
import Globe from './components/Globe'
import SatellitePanel from './components/SatellitePanel'
import { useDataStore } from './hooks/useSatellites'
import './App.css'

function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeLayer, setActiveLayer] = useState<'satellites' | 'aircraft'>('satellites')
  const { satellites, aircraft, loading, error, lastUpdate, fetchData } = useDataStore()
  
  useEffect(() => {
    fetchData()
  }, [])
  
  const stats = {
    satellites: satellites.length,
    aircraft: aircraft.length
  }
  
  return (
    <div className="w-full h-full bg-dark-900 flex flex-col">
      {/* Header */}
      <header className="h-14 bg-dark-800 border-b border-dark-600 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
            <span className="text-lg">🌍</span>
          </div>
          <div>
            <h1 className="text-lg font-semibold text-white tracking-tight">GlobalWatch</h1>
            <span className="text-[10px] text-gray-500">v0.1.0-alpha</span>
          </div>
        </div>
        
        {/* Layer Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveLayer('satellites')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeLayer === 'satellites' 
                ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' 
                : 'bg-dark-700 text-gray-400 border border-transparent hover:bg-dark-600'
            }`}
          >
            🛰️ {stats.satellites}
          </button>
          <button
            onClick={() => setActiveLayer('aircraft')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeLayer === 'aircraft' 
                ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                : 'bg-dark-700 text-gray-400 border border-transparent hover:bg-dark-600'
            }`}
          >
            ✈️ {stats.aircraft}
          </button>
        </div>
        
        {/* Status */}
        <div className="flex items-center gap-3 text-xs">
          {loading && (
            <span className="text-gray-400 animate-pulse flex items-center gap-1">
              <span className="w-2 h-2 bg-orange-500 rounded-full animate-ping"></span>
              Loading...
            </span>
          )}
          {error && <span className="text-red-400">⚠️ Error</span>}
          {lastUpdate && !loading && (
            <span className="text-gray-500">
              {new Date(lastUpdate).toLocaleTimeString()}
            </span>
          )}
          <button 
            onClick={fetchData}
            className="px-2 py-1 bg-dark-700 hover:bg-dark-600 rounded text-gray-400 transition-colors"
          >
            ↻ Refresh
          </button>
        </div>
      </header>
      
      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Globe */}
        <main className="flex-1 relative">
          <Suspense fallback={
            <div className="w-full h-full flex items-center justify-center bg-dark-900">
              <div className="text-center">
                <div className="w-10 h-10 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                <span className="text-gray-400 text-sm">Loading 3D globe...</span>
              </div>
            </div>
          }>
            <Globe 
              satellites={satellites} 
              aircraft={aircraft}
              selectedId={selectedId}
              onSelect={setSelectedId}
              showAircraft={activeLayer === 'aircraft'}
            />
          </Suspense>
        </main>
        
        {/* Side Panel */}
        <aside className="w-80 bg-dark-800 border-l border-dark-600 overflow-y-auto shrink-0">
          <SatellitePanel 
            satellites={satellites}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </aside>
      </div>
    </div>
  )
}

export default App
