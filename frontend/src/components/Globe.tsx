import { useRef, useMemo, useEffect } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Stars, Sphere } from '@react-three/drei'
import * as THREE from 'three'
import type { Satellite, Aircraft } from '../hooks/useSatellites'

interface GlobeProps {
  satellites: Satellite[]
  aircraft: Aircraft[]
  selectedId: string | null
  onSelect: (id: string) => void
  showAircraft: boolean
}

const EARTH_RADIUS = 2
const SAT_SCALE = 0.00005
const AIR_SCALE = 0.0001

function Earth() {
  const meshRef = useRef<THREE.Mesh>(null)
  
  // Create a simple Earth material
  const material = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: '#0d1b2a',
      roughness: 0.9,
      metalness: 0.1,
      wireframe: false,
    })
  }, [])
  
  // Add atmosphere glow
  const glowMaterial = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: '#1b4965',
      transparent: true,
      opacity: 0.3,
      side: THREE.BackSide,
    })
  }, [])
  
  return (
    <group>
      <Sphere ref={meshRef} args={[EARTH_RADIUS, 64, 64]}>
        <primitive object={material} attach="material" />
      </Sphere>
      <Sphere args={[EARTH_RADIUS * 1.05, 32, 32]}>
        <primitive object={glowMaterial} attach="material" />
      </Sphere>
    </group>
  )
}

function SatelliteMarker({ 
  satellite, 
  isSelected, 
  onClick 
}: { 
  satellite: Satellite
  isSelected: boolean
  onClick: () => void 
}) {
  const meshRef = useRef<THREE.Mesh>(null)
  
  const position = useMemo(() => {
    const { latitude, longitude, altitude } = satellite
    const radius = EARTH_RADIUS + Math.min(altitude * SAT_SCALE, 0.5) + 0.05
    
    const phi = (90 - latitude) * (Math.PI / 180)
    const theta = (longitude + 180) * (Math.PI / 180)
    
    return new THREE.Vector3(
      -(radius * Math.sin(phi) * Math.cos(theta)),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    )
  }, [satellite])
  
  useFrame((state) => {
    if (meshRef.current && isSelected) {
      const scale = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.3
      meshRef.current.scale.setScalar(scale)
    } else if (meshRef.current) {
      meshRef.current.scale.setScalar(1)
    }
  })
  
  return (
    <mesh ref={meshRef} position={position} onClick={onClick}>
      <sphereGeometry args={[0.025, 12, 12]} />
      <meshStandardMaterial 
        color={isSelected ? '#00d4ff' : '#ff6b35'}
        emissive={isSelected ? '#00d4ff' : '#ff6b35'}
        emissiveIntensity={isSelected ? 1 : 0.6}
      />
    </mesh>
  )
}

function AircraftMarker({ 
  aircraft 
}: { 
  aircraft: Aircraft 
}) {
  const position = useMemo(() => {
    const { latitude, longitude, altitude } = aircraft
    const radius = EARTH_RADIUS + Math.min(altitude * AIR_SCALE, 0.3) + 0.02
    
    const phi = (90 - latitude) * (Math.PI / 180)
    const theta = (longitude + 180) * (Math.PI / 180)
    
    return new THREE.Vector3(
      -(radius * Math.sin(phi) * Math.cos(theta)),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    )
  }, [aircraft])
  
  return (
    <mesh position={position}>
      <coneGeometry args={[0.015, 0.04, 4]} />
      <meshStandardMaterial 
        color="#39ff14"
        emissive="#39ff14"
        emissiveIntensity={0.5}
      />
    </mesh>
  )
}

function Scene({ satellites, aircraft, selectedId, onSelect, showAircraft }: GlobeProps) {
  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight position={[5, 3, 5]} intensity={1.2} />
      <pointLight position={[-5, -3, -5]} intensity={0.5} color="#4a90d9" />
      
      <Stars radius={100} depth={50} count={3000} factor={4} saturation={0} fade speed={0.5} />
      
      <Earth />
      
      {satellites.map((sat) => (
        <SatelliteMarker
          key={sat.id}
          satellite={sat}
          isSelected={sat.id === selectedId}
          onClick={() => onSelect(sat.id)}
        />
      ))}
      
      {showAircraft && aircraft.slice(0, 200).map((air) => (
        <AircraftMarker key={air.id} aircraft={air} />
      ))}
      
      <OrbitControls 
        enablePan={false}
        minDistance={2.5}
        maxDistance={15}
        autoRotate
        autoRotateSpeed={0.2}
        enableDamping
        dampingFactor={0.05}
      />
    </>
  )
}

export default function Globe({ satellites, aircraft, selectedId, onSelect, showAircraft }: GlobeProps) {
  return (
    <div className="w-full h-full bg-dark-900">
      <Canvas
        camera={{ position: [0, 0, 5], fov: 50 }}
        gl={{ antialias: true, alpha: false }}
      >
        <Scene 
          satellites={satellites} 
          aircraft={aircraft}
          selectedId={selectedId}
          onSelect={onSelect}
          showAircraft={showAircraft}
        />
      </Canvas>
      
      <div className="absolute bottom-4 left-4 text-xs text-gray-400 bg-dark-800/90 px-3 py-2 rounded-lg backdrop-blur-sm">
        🖱️ Drag to rotate • Scroll to zoom • Click marker to select
      </div>
    </div>
  )
}
