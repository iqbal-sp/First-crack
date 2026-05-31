'use client';

// =============================================================================
// WipeTransition
//
// Extremely high-performance Liquid Edge Wipe Transition for the .story-wrapper.
// Uses a solid #060200 backdrop with an organic liquid edge and amber sheen.
// Completely optimized with 2-octave FBM and zero crema coffee texture loops.
// =============================================================================

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

import baseVertex from '@/lib/shaders/base.vert';
import wipeFragment from '@/lib/shaders/wipe-story.frag';

// Helper utility to safely extract shader source code strings in both raw and ES module contexts
const getShaderString = (shader: any): string => {
  if (typeof shader === 'string') return shader;
  if (shader && typeof shader === 'object' && 'default' in shader) {
    return shader.default;
  }
  return String(shader);
};

const SHADER_PARAMS = {
  animSpeed: 0.6, // overall animation speed
};

type WipeTransitionSceneProps = {
  scrollRef: React.MutableRefObject<number>;
  activeRef: React.MutableRefObject<number>;
};

function WipeTransitionScene({ scrollRef, activeRef }: WipeTransitionSceneProps) {
  const { viewport } = useThree();

  const fragmentShader = useMemo(() => getShaderString(wipeFragment), []);

  const simTime = useRef(0);
  const prevNow = useRef(performance.now());

  // ── Uniforms ─────────────────────────────────────────────────────────────
  const uniforms = useMemo(() => ({
    u_scroll: { value: 0.0 },
    u_time: { value: 0.0 },
    u_res: { value: new THREE.Vector2(1, 1) },
    // 0 = curtain fully transparent (narrative plays uncovered);
    // 1 = solid lifting curtain active (Library reveal window).
    u_active: { value: 0.0 },
  }), []);

  // ── Frame loop ────────────────────────────────────────────────────────────
  useFrame((state) => {
    const now = performance.now();
    const dt = Math.min((now - prevNow.current) / 1000, 0.05); // cap at 50ms
    prevNow.current = now;
    simTime.current += dt * SHADER_PARAMS.animSpeed;

    // scrollRef now carries the Library reveal progress (0 → 1 across the window
    // where the Library rises from the viewport bottom to the top). Map it straight
    // to the wipe sweep so the amber liquid edge tracks the uncovering of the
    // sticky Library beneath the story.
    const progress = scrollRef.current;
    // NOT upper-clamped: the driver pushes raw past 1.0 during the hold phase so the
    // shader's edge baseline overshoots above the viewport and fully clears the dark
    // strip at the top. Lower-clamped at 0 only. Combined with the shader's now-linear
    // edge mapping, edge == raw == the Library's top-edge position during the rise, so
    // the liquid edge stays glued to the Library's top corner.
    uniforms.u_scroll.value = Math.max(0.0, progress);
    uniforms.u_active.value = activeRef.current;
    uniforms.u_res.value.set(state.size.width, state.size.height);
    uniforms.u_time.value = simTime.current;
  });

  // ── Single display mesh ───────────────────────────────────────────────────
  return (
    <mesh scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={baseVertex}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}

type WipeTransitionProps = {
  scrollRef: React.MutableRefObject<number>;
  activeRef: React.MutableRefObject<number>;
  active: boolean;
};

export default function WipeTransition({ scrollRef, activeRef, active }: WipeTransitionProps) {
  if (!active) return null;

  return (
    <div style={{
      // Viewport-fixed (not absolute within the 2-viewport-tall story-wrapper) so the
      // shader's uv.y maps 1:1 to the visible viewport. Otherwise the canvas scrolls
      // with the story and the solid curtain edge drifts out of sync with the rising
      // Library, leaving a black gap. Post-pin the story-wrapper has no transform, so
      // `fixed` resolves to the viewport.
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      pointerEvents: 'none',
      zIndex: 7, // Above the Library (z-5) and story-wrapper (z-6) so the curtain covers them during the reveal
    }}>
      <Canvas
        camera={{ position: [0, 0, 1], fov: 45 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        // pointerEvents:none so this viewport-covering canvas never intercepts clicks
        // meant for the Library beneath it.
        style={{ width: '100%', height: '100%', background: 'transparent', pointerEvents: 'none' }}
        dpr={[1, 1.5]}
      >
        <WipeTransitionScene scrollRef={scrollRef} activeRef={activeRef} />
      </Canvas>
    </div>
  );
}
