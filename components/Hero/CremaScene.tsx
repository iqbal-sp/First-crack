'use client';

// ============================================
// CremaScene
// Single-pass crema shader.
// Tidak ada FBO, tidak ada ping-pong, tidak ada multi-pass.
//
// Frame pipeline (per useFrame):
//   1. Update mouse smooth + velocity
//   2. Update ripple ages
//   3. Set uniforms
//   4. Three.js renders single ShaderMaterial mesh → screen
// ============================================

import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';

import baseVertex from '@/lib/shaders/base.vert';
import wipeFragment from '@/lib/shaders/wipe.frag';
import rippleChunk from '@/lib/shaders/ripple.chunk.glsl';
import { useRipple } from './useRipple';
import { TRANSITION_CONFIG } from '@/lib/config';

// Helper utility to safely extract shader source code strings in both raw and ES module contexts
const getShaderString = (shader: any): string => {
  if (typeof shader === 'string') return shader;
  if (shader && typeof shader === 'object' && 'default' in shader) {
    return shader.default;
  }
  return String(shader);
};

// ═══════════════════════════════════════════════════════
// SHADER PARAMETERS — Edit ini untuk customize visual
// Tidak perlu Tweaks Panel — ubah langsung di sini
// ═══════════════════════════════════════════════════════
const SHADER_PARAMS = {
  // Fluid motion
  flowAngle: 324 * Math.PI / 180,  // arah drift (derajat → radian)
  flowSpeed: 0.4,                   // kecepatan drift (0=diam, 1=normal, 2=cepat)
  swirlStr: 0.35,                  // kekuatan vortex cursor (0=tidak ada, 1.2=max)
  turbulence: 0.35,                  // amplitude domain warp (0=smooth, 2.5=chaotic)
  animSpeed: 0.6,                   // kecepatan animasi overall

  // Ripple
  rippleEnabled: true,
  rippleStrength: 1.5,   // kekuatan gelombang (0–4)
  rippleFreq: 10,    // frekuensi ring (4=sedikit, 80=banyak)
  rippleSpeed: 5.0,   // kecepatan ekspansi ring
  rippleDecay: 1.4,   // seberapa cepat ripple menghilang
};
// ═══════════════════════════════════════════════════════

const SPRING_CONFIG = {
  stiffness: 140, // kekuatan tarikan pegas kursor
  damping: 14,    // redaman elastisitas pegas
};

export default function CremaScene({ scrollRef }: { scrollRef: React.MutableRefObject<number> }) {
  const { viewport } = useThree();
  const { maybeSpawnRipple, spawnClickRipple, updateRipples } = useRipple();

  // Inject ripple chunk into wipe fragment shader at build time safely resolving imports
  const fragmentShader = useMemo(() =>
    getShaderString(wipeFragment).replace('__RIPPLE_CHUNK__', getShaderString(rippleChunk)),
    []);

  // ── Mouse / interaction state ────────────────────────────────────────────
  const mouse = useRef(new THREE.Vector2(0.5, 0.5));
  const mouseSmooth = useRef(new THREE.Vector2(0.5, 0.5));
  const mouseVel = useRef(new THREE.Vector2(0, 0));
  const mouseSpringVel = useRef(new THREE.Vector2(0, 0));
  const lastMouse = useRef(new THREE.Vector2(0.5, 0.5));
  const clickStr = useRef(0);
  const clickPos = useRef(new THREE.Vector2(0.5, 0.5));
  const clickAge = useRef(999);
  const simTime = useRef(0);
  const prevNow = useRef(performance.now());
  const t0 = useRef(performance.now());

  // ── Uniforms ─────────────────────────────────────────────────────────────
  const uniforms = useMemo(() => ({
    u_color_to: { value: new THREE.Color('#060200') },
    u_scroll: { value: 0 },
    u_time: { value: 0 },
    u_res: { value: new THREE.Vector2(1, 1) },

    // Crema uniforms
    u_mouse: { value: new THREE.Vector2(0.5, 0.5) },
    u_mouseVel: { value: new THREE.Vector2(0, 0) },
    u_click: { value: 0 },
    u_clickPos: { value: new THREE.Vector2(0.5, 0.5) },
    u_clickAge: { value: 999 },

    // Ripple parameters (consumed by ripple.chunk.glsl)
    u_ripples: { value: new Float32Array(12 * 4) },
    u_rippleStrength: { value: SHADER_PARAMS.rippleStrength },
    u_rippleFreq: { value: SHADER_PARAMS.rippleFreq },
    u_rippleSpeed: { value: SHADER_PARAMS.rippleSpeed },
    u_rippleDecay: { value: SHADER_PARAMS.rippleDecay },
    u_rippleEnabled: { value: SHADER_PARAMS.rippleEnabled ? 1.0 : 0.0 },

    // Fluid parameters
    u_flowAngle: { value: SHADER_PARAMS.flowAngle },
    u_flowSpeed: { value: SHADER_PARAMS.flowSpeed },
    u_swirlStr: { value: SHADER_PARAMS.swirlStr },
    u_turbulence: { value: SHADER_PARAMS.turbulence },
  }), []);

  // ── Pointer event listeners ───────────────────────────────────────────────
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const onMove = (e: PointerEvent) => {
      const x = e.clientX / window.innerWidth;
      const y = 1 - e.clientY / window.innerHeight; // flip Y for WebGL
      mouse.current.set(x, y);
      const t = (performance.now() - t0.current) / 1000;
      maybeSpawnRipple(x, y, t, SHADER_PARAMS.rippleDecay);
    };

    const onDown = (e: PointerEvent) => {
      const x = e.clientX / window.innerWidth;
      const y = 1 - e.clientY / window.innerHeight;
      mouse.current.set(x, y);
      clickStr.current = 1;
      clickPos.current.set(x, y);
      clickAge.current = 0;
      const t = (performance.now() - t0.current) / 1000;
      spawnClickRipple(x, y, t, SHADER_PARAMS.rippleDecay);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [maybeSpawnRipple, spawnClickRipple]);

  // ── Frame loop ────────────────────────────────────────────────────────────
  useFrame((state) => {
    const now = performance.now();
    const dt = Math.min((now - prevNow.current) / 1000, 0.05); // cap at 50ms
    prevNow.current = now;
    simTime.current += dt * SHADER_PARAMS.animSpeed;

    // High-fidelity Spring Physics simulation (substepping for bulletproof stability)
    const substeps = 4;
    const sDt = dt / substeps;
    for (let step = 0; step < substeps; step++) {
      const forceX = -SPRING_CONFIG.stiffness * (mouseSmooth.current.x - mouse.current.x) - SPRING_CONFIG.damping * mouseSpringVel.current.x;
      const forceY = -SPRING_CONFIG.stiffness * (mouseSmooth.current.y - mouse.current.y) - SPRING_CONFIG.damping * mouseSpringVel.current.y;

      mouseSpringVel.current.x += forceX * sDt;
      mouseSpringVel.current.y += forceY * sDt;

      mouseSmooth.current.x += mouseSpringVel.current.x * sDt;
      mouseSmooth.current.y += mouseSpringVel.current.y * sDt;
    }
    mouseVel.current.x = mouseSmooth.current.x - lastMouse.current.x;
    mouseVel.current.y = mouseSmooth.current.y - lastMouse.current.y;
    lastMouse.current.copy(mouseSmooth.current);

    // Click decay
    if (clickStr.current > 0) {
      clickAge.current += dt;
      clickStr.current = Math.max(0, clickStr.current - 0.6 * dt);
    }

    // Advance ripple ages
    const nowT = (now - t0.current) / 1000;
    const packed = updateRipples(nowT, SHADER_PARAMS.rippleDecay);

    // Push all uniforms (scaled dynamically by scrollSpeed config)
    const progress = scrollRef.current;
    uniforms.u_scroll.value = Math.min(1.0, (progress * 2.0) / TRANSITION_CONFIG.scrollSpeed);
    uniforms.u_res.value.set(state.size.width, state.size.height);
    uniforms.u_time.value = simTime.current;
    uniforms.u_mouse.value.copy(mouseSmooth.current);
    uniforms.u_mouseVel.value.copy(mouseVel.current);
    uniforms.u_click.value = clickStr.current;
    uniforms.u_clickPos.value.copy(clickPos.current);
    uniforms.u_clickAge.value = clickAge.current;
    uniforms.u_ripples.value = packed;
  });

  // ── Single display mesh ───────────────────────────────────────────────────
  return (
    <mesh scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={baseVertex}
        fragmentShader={fragmentShader}
      />
    </mesh>
  );
}
