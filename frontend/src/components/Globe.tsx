import { useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Stars, Sphere, Line } from '@react-three/drei'
import * as THREE from 'three'
import type { Satellite } from '../hooks/useSatellites'

interface GlobeProps {
  satellites: Satellite[]
  selectedId: string | null
  onSelect: (id: string) => void
}

// Earth radius in km (scaled down for visualization)
const EARTH_RADIUS = 2
const SCALE_FACTOR = 0.00003 // km to scene units

function Earth() {
  const meshRef = useRef<THREE.Mesh>(null)
  
  // Simple Earth with gradient texture
  const material = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: '#1a365d',
      roughness: 0.8,
      metalness: 0.2,
      wireframe: false,
    })
  }, [])
  
  return (
    <Sphere ref={meshRef} args={[EARTH_RADIUS, 64, 64]}>
      <primitive object={material} attach="material" />
    </Sphere>
  )
}

function SatelliteMarker({ satellite, isSelected, onClick }: { 
  satellite: Satellite
  isSelected: boolean
  onClick: () => void 
}) {
  const meshRef = useRef<THREE.Mesh>(null)
  
  // Convert lat/lon/alt to 3D position
  const position = useMemo(() => {
    const { latitude, longitude, altitude } = satellite
    const radius = EARTH_RADIUS + (altitude * SCALE_FACTOR)
    
    const phi = (90 - latitude) * (Math.PI / 180)
    const theta = (longitude + 180) * (Math.PI / 180)
    
    const x = -(radius * Math.sin(phi) * Math.cos(theta))
    const y = radius * Math.cos(phi)
    const z = radius * Math.sin(phi) * Math.sin(theta)
    
    return new THREE.Vector3(x, y, z)
  }, [satellite])
  
  // Animate pulse for selected satellite
  useFrame((state) => {
    if (meshRef.current && isSelected) {
      const scale = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.2
      meshRef.current.scale.setScalar(scale)
    }
  })
  
  return (
    <mesh ref={meshRef} position={position} onClick={onClick}>
      <sphereGeometry args={[0.03, 16, 16]} />
      <meshStandardMaterial 
        color={isSelected ? '#00C6FF' : '#FF6A00'}
        emissive={isSelected ? '#00C6FF' : '#FF6A00'}
        emissiveIntensity={isSelected ? 0.8 : 0.5}
      />
    </mesh>
  )
}

function Scene({ satellites, selectedId, onSelect }: GlobeProps) {
  return (
    <>
      {/* Ambient light */}
      <ambientLight intensity={0.2} />
      
      {/* Sun-like directional light */}
      <directionalLight position={[5, 3, 5]} intensity={1.5} />
      
      {/* Stars background */}
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade />
      
      {/* Earth */}
      <Earth />
      
      {/* Satellites */}
      {satellites.map((sat) => (
        <SatelliteMarker
          key={sat.id}
          satellite={sat}
          isSelected={sat.id === selectedId}
          onClick={() => onSelect(sat.id)}
        />
      ))}
      
      {/* Camera controls */}
      <OrbitControls 
        enablePan={false}
        minDistance={3}
        maxDistance={10}
        autoRotate
        autoRotateSpeed={0.3}
      />
    </>
  )
}

export default function Globe({ satellites, selectedId, onSelect }: GlobeProps) {
  return (
    <div className="w-full h-full">
      <Canvas
        camera={{ position: [0, 0, 6], fov: 45 }}
        gl={{ antialias: true }}
      >
        <Scene 
          satellites={satellites} 
          selectedId={selectedId}
          onSelect={onSelect}
        />
      </Canvas>
      
      {/* Instructions overlay */}
      <div className="absolute bottom-4 left-4 text-xs text-gray-500 bg-dark-800/80 px-3 py-2 rounded-lg">
        🖱️ Drag to rotate • Scroll to zoom • Click satellite to select
      </div>
    </div>
  )
}
