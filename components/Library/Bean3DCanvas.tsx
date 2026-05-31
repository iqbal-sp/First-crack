'use client'

import { Canvas, useFrame } from '@react-three/fiber'
import { useRef, useMemo, useEffect } from 'react'
import * as THREE from 'three'

type Bean3DProps = {
  roastFor: string
}

function CoffeeBeanModel({ roastFor }: Bean3DProps) {
  const beanRef = useRef<THREE.Group>(null)
  
  // Decide color and texture parameters dynamically based on the roast type
  const isDarkRoast = roastFor?.toLowerCase().includes('espresso')
  const materialProps = useMemo(() => {
    return {
      color: isDarkRoast ? '#201610' : '#4d3319',
      roughness: isDarkRoast ? 0.08 : 0.65,
      metalness: isDarkRoast ? 0.35 : 0.05,
      clearcoat: isDarkRoast ? 0.8 : 0.0,
      clearcoatRoughness: 0.1,
    }
  }, [isDarkRoast])

  // Mouse tracking position reference
  const mouseRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Normalize coordinate: -1 to 1 range
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1
      mouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1
    }
    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [])

  // Animation update loop for dynamic floating & rotating (sunlight shadow alignment)
  useFrame((state) => {
    if (!beanRef.current) return
    
    const elapsedTime = state.clock.getElapsedTime()

    // 1. Procedural floating (sine wave oscillation)
    const floatY = Math.sin(elapsedTime * 1.5) * 0.25
    
    // 2. Slow base spin
    const baseSpin = elapsedTime * 0.4

    // 3. Mouse-hover interactive rotation (spring/lerp interpolation)
    const targetRotX = mouseRef.current.y * 0.6
    const targetRotY = mouseRef.current.x * 0.6

    // Apply lerped values
    beanRef.current.position.y = THREE.MathUtils.lerp(beanRef.current.position.y, floatY, 0.05)
    
    beanRef.current.rotation.x = THREE.MathUtils.lerp(beanRef.current.rotation.x, targetRotX, 0.05)
    beanRef.current.rotation.y = THREE.MathUtils.lerp(beanRef.current.rotation.y, baseSpin + targetRotY, 0.05)
  })

  // We construct a premium 3D coffee bean procedurally by merging two squashed, slightly rotated spheres
  // to form the classic dual-lobed coffee bean shape with a natural crease down the middle!
  return (
    <group ref={beanRef}>
      {/* Left lobe */}
      <mesh position={[-0.32, 0, 0]} rotation={[0, 0, 0.08]}>
        <sphereGeometry args={[0.65, 32, 32]} />
        <meshStandardMaterial {...materialProps} />
      </mesh>
      
      {/* Right lobe */}
      <mesh position={[0.32, 0, 0]} rotation={[0, 0, -0.08]}>
        <sphereGeometry args={[0.65, 32, 32]} />
        <meshStandardMaterial {...materialProps} />
      </mesh>
    </group>
  )
}

export default function Bean3DCanvas({ roastFor }: Bean3DProps) {
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas
        camera={{ position: [0, 0, 3], fov: 45 }}
        gl={{ alpha: true, antialias: true }}
        style={{ width: '100%', height: '100%' }}
      >
        <ambientLight intensity={1.8} color="#f5e6c8" />
        <directionalLight position={[2, 4, 3]} intensity={2.5} castShadow />
        <pointLight position={[-2, -3, -2]} intensity={1.0} color="#a0917a" />
        <CoffeeBeanModel roastFor={roastFor} />
      </Canvas>
    </div>
  )
}
