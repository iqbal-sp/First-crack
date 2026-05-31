'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// ── 1. GLSL SHADER MATERIAL FOR HIGH-PERFORMANCE PERFECT CIRCULAR BUBBLES ────
const bubbleShader = {
  uniforms: {
    u_time: { value: 0 },
  },
  vertexShader: `
    uniform float u_time;
    attribute float aspeed;
    varying float vspeed;
    void main() {
      vspeed = aspeed;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      // Size attenuation with a micro-fine bubble size multiplier (scaled down from 0.25 to 0.11)
      gl_PointSize = (320.0 / -mvPosition.z) * 0.11; 
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    uniform float u_time;
    varying float vspeed;
    void main() {
      // Coordinates centered on the point
      vec2 uv = gl_PointCoord - vec2(0.5);
      
      // Calculate circular distance (perfect circle geometry)
      float dist = length(uv);
      if (dist > 0.5) discard;
      
      // Beautiful anti-aliased soft edge for a glowing liquid bubble look
      float alpha = smoothstep(0.5, 0.15, dist) * 0.32;
      
      // Warm golden amber glowing bubble
      gl_FragColor = vec4(0.937, 0.624, 0.153, alpha);
    }
  `
};

// ── 2. BACKGROUND AROMA PARTICLES (MICRO-FINE WATER BUBBLES) ────────────────
export default function AromaScene({ scrollRef }: { scrollRef?: React.MutableRefObject<number> }) {
  const pointsRef = useRef<THREE.Points>(null);

  // 200 particles for high-fidelity density
  const count = 200;
  
  // Stable particle coordinates, offsets, and speeds
  const [positions, offsets, speeds] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const offs = new Float32Array(count);
    const spds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      pos[i * 3 + 0] = (Math.random() - 0.5) * 10; // X
      pos[i * 3 + 1] = (Math.random() - 0.5) * 8;  // Y
      pos[i * 3 + 2] = (Math.random() - 0.5) * 6;  // Z

      offs[i] = Math.random() * Math.PI * 2;       // wobble offset phase
      spds[i] = 0.08 + Math.random() * 0.18;       // upward ascending base speed
    }

    return [pos, offs, spds];
  }, []);

  useFrame((state) => {
    if (!pointsRef.current) return;

    const geo = pointsRef.current.geometry;
    const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
    const time = state.clock.getElapsedTime();
    const progress = scrollRef ? scrollRef.current : 0;

    // Scale speed multiplier dynamically based on transition progress (progress 0.30 to 0.633)
    const scaleProgress = Math.min(1, Math.max(0, (progress - 0.30) / 0.333));
    const speedMultiplier = 1.0 + Math.sin(scaleProgress * Math.PI) * 3.5;

    // Update u_time uniform inside the custom shader
    const mat = pointsRef.current.material as THREE.ShaderMaterial;
    if (mat.uniforms && mat.uniforms.u_time) {
      mat.uniforms.u_time.value = time;
    }

    for (let i = 0; i < count; i++) {
      // 1. Ascending rise with custom drag lift (pulsating bubbles rising through water)
      let y = posAttr.getY(i);
      const verticalPulse = 1.0 + Math.sin(time * 1.8 + offsets[i]) * 0.28;
      y += speeds[i] * 0.024 * verticalPulse * speedMultiplier;

      // Recirculate when bubble exits the camera viewport
      if (y > 4.2) {
        y = -4.2;
        posAttr.setX(i, (Math.random() - 0.5) * 10);
      }
      posAttr.setY(i, y);

      // 2. Soft horizontal sway (organic fluid wobble)
      let x = posAttr.getX(i);
      x += Math.sin(time * 0.7 + offsets[i]) * 0.005;
      posAttr.setX(i, x);

      let z = posAttr.getZ(i);
      z += Math.cos(time * 0.7 + offsets[i]) * 0.003;
      posAttr.setZ(i, z);
    }

    // Flag attributes for GPU update
    posAttr.needsUpdate = true;

    // Gentle global rotation on the points mesh
    pointsRef.current.rotation.y = time * 0.008;
  });

  // Material instance memoized for extreme lifecycle performance
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(bubbleShader.uniforms),
      vertexShader: bubbleShader.vertexShader,
      fragmentShader: bubbleShader.fragmentShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  }, []);

  return (
    <points ref={pointsRef} material={material}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-aspeed"
          args={[speeds, 1]}
        />
      </bufferGeometry>
    </points>
  );
}

// ── 3. LABEL 3D SCROLL-TRIGGERED INDICATOR ──────────────────────────────────
export function Label3DIndicator({ scrollRef }: { scrollRef: React.MutableRefObject<number> }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!meshRef.current) return;
    const progress = scrollRef.current; // exact ScrollTrigger progress (0 to 1)
    const time = state.clock.getElapsedTime();

    // 1. Rotate ring based on ScrollTrigger progress
    meshRef.current.rotation.x = progress * Math.PI * 2.0;
    
    // 2. Add a soft procedural drift on other axes
    meshRef.current.rotation.y = time * 0.45 + progress * Math.PI;
    meshRef.current.rotation.z = Math.sin(time * 0.5) * 0.15;
  });

  return (
    <mesh ref={meshRef} scale={[0.9, 0.9, 0.9]}>
      <torusGeometry args={[0.55, 0.14, 8, 20]} />
      <meshBasicMaterial 
        color="#BA7517" // Golden-amber wireframe ring
        wireframe 
        transparent 
        opacity={0.65} 
      />
    </mesh>
  );
}
