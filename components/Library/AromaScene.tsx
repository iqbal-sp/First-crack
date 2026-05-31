'use client'

import { Canvas, useFrame, useLoader } from '@react-three/fiber'
import { useRef, useEffect, Suspense } from 'react'
import * as THREE from 'three'

type AromaSceneProps = {
  imageUrl: string
  name: string
}

function InteractiveImageCard({ imageUrl, name }: { imageUrl: string; name: string }) {
  const meshRef = useRef<THREE.Mesh>(null)
  
  // Construct a same-origin proxy URL to completely bypass remote AWS S3 CORS restrictions
  const proxyUrl = `/api/proxy-image?url=${encodeURIComponent(imageUrl)}`
  
  // Load texture using standard THREE.TextureLoader through the server-side proxy
  const texture = useLoader(THREE.TextureLoader, proxyUrl)

  // Apply premium settings to the loaded texture
  useEffect(() => {
    if (texture) {
      texture.minFilter = THREE.LinearFilter
      texture.generateMipmaps = false
      texture.colorSpace = THREE.SRGBColorSpace
    }
  }, [texture])

  // Mouse coordinate refs
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 })

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Normalize coordinate: -1 to 1 range
      mouseRef.current.targetX = (e.clientX / window.innerWidth) * 2 - 1
      mouseRef.current.targetY = -(e.clientY / window.innerHeight) * 2 + 1
    }
    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [])

  // Dynamic animation frame loop
  useFrame((state) => {
    if (!meshRef.current) return

    const elapsed = state.clock.getElapsedTime()

    // Smooth spring physics interpolation
    mouseRef.current.x = THREE.MathUtils.lerp(mouseRef.current.x, mouseRef.current.targetX, 0.08)
    mouseRef.current.y = THREE.MathUtils.lerp(mouseRef.current.y, mouseRef.current.targetY, 0.08)

    // calculate dynamic tilt based on mouse position
    const tiltX = mouseRef.current.y * 0.35 // tilt up/down
    const tiltY = mouseRef.current.x * 0.35 // tilt left/right

    // Gentle float oscillation
    const floatY = Math.sin(elapsed * 1.4) * 0.06
    const floatZ = Math.cos(elapsed * 1.1) * 0.03

    // Apply rotation and positions
    meshRef.current.rotation.x = tiltX
    meshRef.current.rotation.y = tiltY
    meshRef.current.rotation.z = mouseRef.current.x * -0.03
    
    meshRef.current.position.y = floatY
    meshRef.current.position.z = floatZ
  })

  // We project the image texture onto a 3D Plane Card with a rich material to catch reflections
  return (
    <mesh ref={meshRef} castShadow receiveShadow>
      <planeGeometry args={[2.4, 3.1]} />
      <meshPhysicalMaterial 
        map={texture} 
        roughness={0.15} 
        metalness={0.1} 
        clearcoat={0.8} 
        clearcoatRoughness={0.15}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

export default function AromaScene({ imageUrl, name }: AromaSceneProps) {
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas
        camera={{ position: [0, 0, 3.6], fov: 45 }}
        gl={{ alpha: true, antialias: true }}
        style={{ width: '100%', height: '100%' }}
      >
        <ambientLight intensity={1.5} color="#f5e6c8" />
        <directionalLight position={[3, 5, 4]} intensity={2.8} castShadow />
        <pointLight position={[-3, -4, -2]} intensity={1.0} color="#a0917a" />
        <Suspense fallback={null}>
          <InteractiveImageCard imageUrl={imageUrl} name={name} />
        </Suspense>
      </Canvas>
    </div>
  )
}
