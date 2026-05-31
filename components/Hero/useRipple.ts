// useRipple.ts
// Manages up to 12 simultaneous ripple slots.
// Ported dari ripple system di Shader_Wallpapers.html.

import { useRef, useCallback } from 'react';

const RMAX = 12;

// ─── RIPPLE PARAMETERS ───────────────────────────────────
// Edit nilai ini untuk mengubah feel ripple
const RIPPLE_PARAMS = {
  spawnGap:      0.08,  // minimum mouse travel sebelum spawn ripple baru
  clickStrength: 1.6,   // strength ripple saat click
  trailStrength: 0.45,  // base strength untuk mouse trail ripple
  trailVelBoost: 6,     // seberapa besar velocity boost trail strength
  maxAge:        5,     // detik sebelum ripple dianggap expired
};
// ─────────────────────────────────────────────────────────

export function useRipple() {
  // Each ripple: [x, y, age, strength] × 12 → Float32Array(48)
  const rPacked = useRef(new Float32Array(RMAX * 4));
  const rSpawnT = useRef(new Float32Array(RMAX).fill(-1e9));
  const rIdx    = useRef(0);
  const lastSX  = useRef(0.5);
  const lastSY  = useRef(0.5);

  const spawnRipple = useCallback((x: number, y: number, t: number, str: number, decay: number = 1.4) => {
    // Bug #4 fix: cari slot expired dulu, hindari overwrite ripple yang masih aktif dengan decay dinamis
    const maxAge = RIPPLE_PARAMS.maxAge / Math.max(0.2, decay);
    let slot = rIdx.current;
    for (let k = 0; k < RMAX; k++) {
      const idx = (rIdx.current + k) % RMAX;
      const age = t - rSpawnT.current[idx];
      if (rSpawnT.current[idx] < -1e8 || age > maxAge) {
        slot = idx;
        break;
      }
    }
    rPacked.current[slot * 4]     = x;
    rPacked.current[slot * 4 + 1] = y;
    rPacked.current[slot * 4 + 2] = 0;   // age reset
    rPacked.current[slot * 4 + 3] = str;
    rSpawnT.current[slot] = t;
    rIdx.current = (slot + 1) % RMAX;
  }, []);

  const maybeSpawnRipple = useCallback((x: number, y: number, t: number, decay: number = 1.4) => {
    const dist = Math.hypot(x - lastSX.current, y - lastSY.current);
    if (dist < RIPPLE_PARAMS.spawnGap) return;
    const str = Math.min(1, RIPPLE_PARAMS.trailStrength + dist * RIPPLE_PARAMS.trailVelBoost);
    spawnRipple(x, y, t, str, decay);
    lastSX.current = x;
    lastSY.current = y;
  }, [spawnRipple]);

  const spawnClickRipple = useCallback((x: number, y: number, t: number, decay: number = 1.4) => {
    spawnRipple(x, y, t, RIPPLE_PARAMS.clickStrength, decay);
  }, [spawnRipple]);

  // Call every frame — advances ripple ages, zeros expired slots
  const updateRipples = useCallback((nowT: number, decay: number) => {
    for (let i = 0; i < RMAX; i++) {
      const age    = nowT - rSpawnT.current[i];
      const maxAge = RIPPLE_PARAMS.maxAge / Math.max(0.2, decay);
      if (age > maxAge || rSpawnT.current[i] < -1e8) {
        rPacked.current[i * 4 + 3] = 0; // zero strength = inactive
      }
      rPacked.current[i * 4 + 2] = age; // write current age
    }
    return rPacked.current;
  }, []);

  return { maybeSpawnRipple, spawnClickRipple, updateRipples, rPacked };
}
