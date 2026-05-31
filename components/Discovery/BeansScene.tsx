'use client';

import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, Center } from '@react-three/drei';
import * as THREE from 'three';

interface BeansSceneProps {
  scrollRef: React.MutableRefObject<number>;
  velocityRef: React.MutableRefObject<number>;
}

export default function BeansScene({ scrollRef, velocityRef }: BeansSceneProps) {
  // Load the high-fidelity GLTF coffee beans model
  const { scene } = useGLTF('/models/beans.glb');
  const groupRef = useRef<THREE.Group>(null);

  // Soften material contrast by increasing roughness and lowering metalness
  useEffect(() => {
    scene.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        // Soften sharp reflections
        child.material.roughness = 0.65;
        child.material.metalness = 0.15;
        
        // Tone down clearcoat gloss if present
        if (child.material.clearcoat !== undefined) {
          child.material.clearcoat = 0.25;
          child.material.clearcoatRoughness = 0.45;
        }
      }
    });
  }, [scene]);

  // Refs for custom lighting to enable GPU-accelerated sweeping specular highlights
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const pointLightRef = useRef<THREE.PointLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);

  // Smooth GPU-level progress tracking to filter micro-jitters while locking instantly on scroll stop
  const lerpedProgress = useRef(0);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const progress = scrollRef.current; // exact ScrollTrigger progress (0 to 1)
    const isDesktop = window.innerWidth >= 1200;

    // 1. Clamped delta to prevent massive jumps when switching browser tabs
    const dt = Math.min(delta, 0.1);

    // 2. Snappy Progress Damping (Frame-rate independent catch-up)
    // Using lambda = 8.0 for snappy progress following that settles and freezes rigidly on scroll stop
    lerpedProgress.current = THREE.MathUtils.damp(lerpedProgress.current, progress, 8.0, dt);
    const p = lerpedProgress.current;

    // 3. Dynamic Progress-Based Calculations (Transition Phase Stage 1 -> Stage 2)
    // Stretched transition range [0.30, 0.633] for majestic slow transition feeling in a 6-viewport timeline
    const scaleProgress = Math.min(1, Math.max(0, (p - 0.30) / 0.333));

    // Premium quintic ease-in-out curve for heavy, high-end momentum and weight
    const easeT = scaleProgress < 0.5
      ? 16 * Math.pow(scaleProgress, 5)
      : 1 - Math.pow(-2 * scaleProgress + 2, 5) / 2;

    // 4. Progress-Based Target Values (Completely static and stable when scroll stops)
    // Base scale starts at 0.798 (5% reduction from 0.84) and scales up to 1.122 (15% reduction from 1.32) in the center
    const startScale = 0.798;
    const targetScale = 1.122;
    const targetScaleVal = startScale + (targetScale - startScale) * easeT;

    const startX = isDesktop ? 2.0 : 0.0;
    const targetXVal = startX * (1 - easeT);

    const startY = isDesktop ? -1.1 : 0.0;
    const targetY = -0.15;
    const targetYVal = startY + (targetY - startY) * easeT;

    const startZ = 0.0;
    const targetZ = 1.4; // Brought slightly closer to exaggerate depth
    const targetZVal = startZ + (targetZ - startZ) * easeT;

    const targetRotYVal = p * (230 * Math.PI / 180);
    const targetRotXVal = p * (180 * Math.PI / 180);
    const targetRotZVal = p * (180 * Math.PI / 180);

    // 5. Unified Damping to Targets (Silky smooth transition, stable settle, zero drift/shaking/backward spinning)
    // Using lambda = 6.0 for a luxurious, heavy physical catch-up lag that settles and freezes rigidly
    groupRef.current.scale.x = THREE.MathUtils.damp(groupRef.current.scale.x, targetScaleVal, 6.0, dt);
    groupRef.current.scale.y = THREE.MathUtils.damp(groupRef.current.scale.y, targetScaleVal, 6.0, dt);
    groupRef.current.scale.z = THREE.MathUtils.damp(groupRef.current.scale.z, targetScaleVal, 6.0, dt);

    groupRef.current.position.x = THREE.MathUtils.damp(groupRef.current.position.x, targetXVal, 6.0, dt);
    groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, targetYVal, 6.0, dt);
    groupRef.current.position.z = THREE.MathUtils.damp(groupRef.current.position.z, targetZVal, 6.0, dt);

    groupRef.current.rotation.x = THREE.MathUtils.damp(groupRef.current.rotation.x, targetRotXVal, 6.0, dt);
    groupRef.current.rotation.y = THREE.MathUtils.damp(groupRef.current.rotation.y, targetRotYVal, 6.0, dt);
    groupRef.current.rotation.z = THREE.MathUtils.damp(groupRef.current.rotation.z, targetRotZVal, 6.0, dt);

    // 6. Cinematic Camera Dolly Zoom (Compresses focal length as the centerpiece bean gets closer)
    const startFov = 45;
    const targetFov = 37.5; // Compressed camera perspective for maximum cinematic drama
    if (state.camera instanceof THREE.PerspectiveCamera) {
      state.camera.fov = startFov + (targetFov - startFov) * easeT;
      state.camera.updateProjectionMatrix();
    }

    const startCamZ = 5.5;
    const targetCamZ = 6.4; // Camera shifts back dynamically to balance composition while increasing focal compression
    state.camera.position.z = startCamZ + (targetCamZ - startCamZ) * easeT;

    // 7. Cinematic Light Sweeping (GPU-accelerated shadow/highlight shifts over the glossy coffee beans)
    if (dirLightRef.current) {
      // Moves directionally to cast sweeping golden specular highlights in sync with scroll progress
      const lightAngle = p * Math.PI * 0.65;
      dirLightRef.current.position.x = 6 * Math.cos(lightAngle);
      dirLightRef.current.position.z = 6 * Math.sin(lightAngle) + 4;
      dirLightRef.current.intensity = 2.0 + easeT * 1.2; // Moderated to peak at 3.2 instead of 5.0
    }
    if (pointLightRef.current) {
      // Moves point light from deep shadow to a filling highlight
      pointLightRef.current.position.y = -6 + easeT * 12;
    }
    if (rimLightRef.current) {
      // Dynamic rim lighting sweeps from behind, establishing a majestic glowing outline
      rimLightRef.current.intensity = easeT * 2.2; // Moderated to peak at 2.2 instead of 3.5
    }
  });

  return (
    <>
      {/* Premium cinematic lighting that sweeps dynamically on scroll */}
      <ambientLight intensity={0.9} color="#F5E6C8" />
      <directionalLight ref={dirLightRef} position={[5, 8, 5]} intensity={2.0} color="#EF9F27" />
      <pointLight ref={pointLightRef} position={[-5, 5, -5]} intensity={1.0} color="#ffffff" />
      <directionalLight ref={rimLightRef} position={[-6, 2, -6]} intensity={0} color="#F5E6C8" />

      <group ref={groupRef}>
        <Center>
          <primitive
            object={scene}
            scale={[1.0, 1.0, 1.0]} // Managed dynamically and cleanly on the GPU by groupRef.scale
          />
        </Center>
      </group>
    </>
  );
}

// Preload the GLTF asset for instant rendering
useGLTF.preload('/models/beans.glb');
