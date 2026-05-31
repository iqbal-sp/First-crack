// wipe-story.frag
// High-performance page transition shader for the .story-wrapper.
// Fills the curtain with solid #060200 and animates an organic liquid wave edge.
// Optimized with 2-octave FBM and zero expensive crema coffee speck loops.

precision highp float;

uniform float     u_scroll;
uniform float     u_time;
uniform vec2      u_res;
uniform float     u_active;

varying vec2 vUv;

// ── Simplex noise ─────────────────────────────────────────────────────────────

vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float noise(vec2 p) {
  const float K1 = 0.366025404;
  const float K2 = 0.211324865;
  vec2 i = floor(p + (p.x + p.y) * K1);
  vec2 a = p - i + (i.x + i.y) * K2;
  float m = step(a.y, a.x);
  vec2 o = vec2(m, 1.0 - m);
  vec2 b = a - o + K2;
  vec2 c = a - 1.0 + 2.0 * K2;
  vec3 h = max(0.5 - vec3(dot(a,a), dot(b,b), dot(c,c)), 0.0);
  vec3 n = h*h*h*h * vec3(
    dot(a, hash2(i)),
    dot(b, hash2(i + o)),
    dot(c, hash2(i + 1.0))
  );
  return dot(n, vec3(70.0));
}

// 2-octave FBM for lightweight, high-FPS mobile performance
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 2; i++) {
    v += a * noise(p);
    p = p * 2.02 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv01 = vUv;
  float aspect = u_res.x / u_res.y;
  vec2 st = vec2(uv01.x * aspect, uv01.y);

  // Gentle dome arch: the middle of the rip sits higher while the left & right
  // corners droop down, so the boundary reads as a soft liquid curve instead of a
  // flat horizontal line. cos() peaks (=1) at center x=0.5 and falls to 0 at both edges.
  float arch = cos((uv01.x - 0.5) * 3.14159265) * 0.07;

  // 1. Base Sweep Threshold (undistorted) to calculate the boundary mask.
  // Larger-amplitude organic swell so the edge visibly waves rather than reading flat.
  float wave = sin(st.x * 11.0 + u_time * 1.6) * 0.045
             + cos(st.x * 26.0 - u_time * 2.4) * 0.022
             + sin(st.x * 48.0 + u_time * 3.2) * 0.010
             + arch;

  // Ragged tear: smaller-scale FBM + a high-frequency jagged detail noise so the edge
  // reads as torn/messy yet fine, instead of a smooth wave.
  float thresholdNoise = fbm(st * 9.0 + vec2(0.0, u_time * 0.4)) * 0.060
                       + noise(st * 26.0 - vec2(0.0, u_time * 0.6)) * 0.018;
  float thresholdBase = uv01.y - wave - thresholdNoise;
  // The Library's top tracks min(1, u_scroll); pow(u_scroll, 1.5) keeps the curtain
  // edge BELOW the Library top while u_scroll < 1 (curtain rises slower → no black
  // gap, Library uncovered as the curtain lifts). u_scroll is NOT clamped to 1: the
  // driver pushes it past 1 at the end so the edge (plus its soft feather) overshoots
  // above the viewport, fully clearing the dark strip at the top once the Library has
  // covered the screen.
  // LINEAR mapping: edge baseline == u_scroll (Library top-edge position in uv).
  // Subtract 100px in uv-space so the amber line sits 100px BELOW the Library top,
  // giving a small visual overlap before the Library content appears.
  // During the hold phase u_scroll climbs past 1 (overshoot) so the edge exits the
  // top of the screen and fully clears the dark strip.
  float adjustedScroll = max(u_scroll, 0.0) - (170.0 / u_res.y);

  // Localized liquid distortion mask - wider to allow smooth displacement transition
  float boundaryMask = smoothstep(0.28, 0.0, abs(thresholdBase - adjustedScroll));

  // 2. High-quality organic liquid noise displacement using FBM (tighter scale)
  vec2 liquidNoise = vec2(
    fbm(st * 9.0 + vec2(u_time * 0.3, st.y * 1.5)),
    fbm(st * 9.0 + vec2(st.x * 1.5, -u_time * 0.3))
  ) - 0.5;

  // Displace UVs organically near the transition edge (stronger liquid warp)
  vec2 displacement = liquidNoise * 0.10 * boundaryMask;
  vec2 distortedUv = uv01 + displacement;
  distortedUv = clamp(distortedUv, 0.001, 0.999);

  // ── Edge Feathering & Wipe Transition (Using Distorted UV) ───────────────────
  vec2 stDistorted = vec2(distortedUv.x * aspect, distortedUv.y);

  // Distorted dome arch (matches the base arch, using the warped x)
  float archDist = cos((distortedUv.x - 0.5) * 3.14159265) * 0.07;

  // Distorted organic wave boundary (matches the base wave above)
  float waveDist = sin(stDistorted.x * 11.0 + u_time * 1.6) * 0.045
                 + cos(stDistorted.x * 26.0 - u_time * 2.4) * 0.022
                 + sin(stDistorted.x * 48.0 + u_time * 3.2) * 0.010
                 + archDist;

  // Distorted ragged threshold noise (matches base)
  float thresholdNoiseDist = fbm(stDistorted * 9.0 + vec2(0.0, u_time * 0.4)) * 0.060
                           + noise(stDistorted * 26.0 - vec2(0.0, u_time * 0.6)) * 0.018;
  float thresholdDist = distortedUv.y - waveDist - thresholdNoiseDist;

  // Edge Feathering — thin & crisp (was 0.14): a tight torn edge, with fine
  // high-frequency jagged noise so the boundary frays rather than blurs.
  float edgeWidth = 0.04;
  float microNoise = noise(stDistorted * 60.0 + vec2(0.0, u_time * 0.9)) * 0.018;
  float factor = smoothstep(adjustedScroll - edgeWidth - microNoise, adjustedScroll + edgeWidth + microNoise, thresholdDist);

  // Localized liquid distortion mask for final glow (tighter to match the crisp edge)
  float finalBoundaryMask = smoothstep(0.16, 0.0, abs(thresholdDist - adjustedScroll));

  // Solid curtain that LIFTS upward to uncover the Library beneath it.
  //   ABOVE the rising edge  → solid #060200 (the Library is hidden)
  //   BELOW the rising edge  → transparent (the Library shows through)
  // As u_scroll goes 0 → 1 the liquid edge sweeps from the bottom of the screen
  // to the top, so the solid curtain lifts away and the Library is revealed from
  // the bottom up.
  vec3 curtainCol = vec3(0.024, 0.008, 0.0);
  vec4 colTo = vec4(curtainCol, 0.0);                          // transparent (revealed)
  vec4 finalCol = mix(colTo, vec4(curtainCol, 1.0), factor);   // below edge transparent, above edge solid

  // Warm glowing torn edge — two layers:
  //   • a bright, tight amber core riding right on the rip
  //   • a wider, softer warm amber bleed out from it
  // so the transition reads warmer / more luminous around the torn boundary.
  float edgeDist = abs(thresholdDist - adjustedScroll);
  vec3 coreColor = vec3(1.00, 0.78, 0.34);   // bright warm amber
  vec3 haloColor = vec3(0.92, 0.50, 0.16);   // deeper amber bleed
  float coreSheen = smoothstep(0.035, 0.0, edgeDist) * finalBoundaryMask;
  float haloGlow  = smoothstep(0.16, 0.0, edgeDist) * finalBoundaryMask;
  finalCol.rgb += coreColor * coreSheen * 0.75;          // luminous core
  finalCol.rgb += haloColor * haloGlow * haloGlow * 0.40; // soft warm halo (squared → falls off gently)
  finalCol.a = clamp(finalCol.a + coreSheen * 0.95 + haloGlow * 0.30, 0.0, 1.0);

  // u_active gates the whole curtain: 0 during the narrative (fully transparent so
  // the story plays uncovered), 1 only during the Library reveal window.
  finalCol *= u_active;

  gl_FragColor = finalCol;
}
