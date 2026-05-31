// wipe.frag
// Custom fragment shader for the Liquid Edge Wipe Transition.
// Distorts the boundary between procedural Crema and solid u_color_to (#060200).
// Fully compatible with original crema.frag uniforms and concept.

precision highp float;

uniform vec3      u_color_to;
uniform float     u_scroll;
uniform float     u_time;
uniform vec2      u_res;

// Crema uniforms (interactive)
uniform vec2  u_mouse;
uniform vec2  u_mouseVel;
uniform float u_click;
uniform vec2  u_clickPos;
uniform float u_clickAge;

// Fluid controls (interactive)
uniform float u_flowAngle;
uniform float u_flowSpeed;
uniform float u_swirlStr;
uniform float u_turbulence;

varying vec2 vUv;

__RIPPLE_CHUNK__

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

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.02 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

// ── Color palette — amber · molasses · milk ───────────────────────────────────
vec3 palette(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c0 = vec3(0.045, 0.022, 0.008);  // darkest — near black
  vec3 c1 = vec3(0.30,  0.10,  0.03);   // deep brown
  vec3 c2 = vec3(0.72,  0.34,  0.08);   // amber
  vec3 c3 = vec3(0.96,  0.66,  0.22);   // golden
  vec3 c4 = vec3(1.00,  0.92,  0.74);   // cream
  vec3 c5 = vec3(1.00,  0.98,  0.94);   // milky white highlight
  vec3 col = mix(c0, c1, smoothstep(0.00, 0.25, t));
  col = mix(col, c2, smoothstep(0.25, 0.55, t));
  col = mix(col, c3, smoothstep(0.55, 0.82, t));
  col = mix(col, c4, smoothstep(0.85, 0.95, t));
  col = mix(col, c5, smoothstep(0.93, 1.00, t));
  return col;
}

void main() {
  vec2 uv01 = vUv;
  float aspect = u_res.x / u_res.y;
  vec2 st = vec2(uv01.x * aspect, uv01.y);

  // 1. Base Sweep Threshold (undistorted) to calculate the boundary mask
  float wave = sin(st.x * 5.0 + u_time * 1.5) * 0.04
             + cos(st.x * 12.0 - u_time * 2.2) * 0.015
             + sin(st.x * 22.0 + u_time * 3.0) * 0.006;
  
  float thresholdNoise = fbm(st * 4.0 + vec2(0.0, u_time * 0.4)) * 0.05;
  float thresholdBase = uv01.y - wave - thresholdNoise;
  float adjustedScroll = u_scroll * 1.4 - 0.2;

  // Localized liquid distortion mask - wider to allow smooth displacement transition
  float boundaryMask = smoothstep(0.28, 0.0, abs(thresholdBase - adjustedScroll));

  // 2. High-quality organic liquid noise displacement using FBM
  vec2 liquidNoise = vec2(
    fbm(st * 5.0 + vec2(u_time * 0.3, st.y * 1.5)),
    fbm(st * 5.0 + vec2(st.x * 1.5, -u_time * 0.3))
  ) - 0.5;
  
  // Displace UVs organically near the transition edge
  vec2 displacement = liquidNoise * 0.08 * boundaryMask;
  vec2 distortedUv = uv01 + displacement;
  distortedUv = clamp(distortedUv, 0.001, 0.999);

  // ── Calculate Procedural Crema Color (Using Distorted UV) ────────────────────────
  vec2 uvCrema = (distortedUv * u_res - 0.5 * u_res) / min(u_res.x, u_res.y);
  vec2 m = (u_mouse * u_res - 0.5 * u_res) / min(u_res.x, u_res.y);
  vec2 cp = (u_clickPos * u_res - 0.5 * u_res) / min(u_res.x, u_res.y);

  float tCrema = u_time * 0.08 * u_flowSpeed;
  vec2 flowDir = vec2(cos(u_flowAngle), sin(u_flowAngle));

  // Swirl calculation
  vec2 dCrema = uvCrema - m;
  float distCrema = length(dCrema);
  float pullCrema = min(u_swirlStr / (distCrema * distCrema + 0.25), 2.5);
  float angCrema = pullCrema * 0.6 + tCrema * 0.5;
  float svC = sin(angCrema), cvC = cos(angCrema);
  vec2 swirled = m + mat2(cvC, -svC, svC, cvC) * dCrema;

  // Ripple displacement applied to crema swirled coordinates
  vec2 dispCrema = rippleDisplace(distortedUv);
  swirled += dispCrema * 1.0;

  // Domain warp
  float amp = u_turbulence;
  vec2 q = vec2(
    fbm(swirled + flowDir * tCrema * 0.4 + vec2(0.0,  tCrema)),
    fbm(swirled + flowDir * tCrema * 0.4 + vec2(5.2, -tCrema * 0.7))
  );
  vec2 r = vec2(
    fbm(swirled + amp * 1.7 * q + vec2(1.7, 9.2) + 0.15 * u_mouseVel),
    fbm(swirled + amp * 1.7 * q + vec2(8.3, 2.8) - 0.15 * u_mouseVel)
  );
  float n = fbm(swirled + amp * 3.0 * r);

  // Click shockwave
  float cd = length(uvCrema - cp);
  float clickWave = sin(cd * 18.0 - u_clickAge * 14.0)
                  * exp(-cd * 2.0) * exp(-u_clickAge * 1.8) * u_click;
  n += clickWave * 0.35;

  // Crema specks
  float specks = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2  g  = swirled * (3.5 + fi * 2.0) + r * 1.2 + vec2(0.0, tCrema * 0.4 + fi);
    float bn = noise(g);
    specks += smoothstep(0.55, 0.78, bn) * (0.35 - fi * 0.08);
  }

  float vCrema = n * 0.55 + 0.45;
  vCrema += specks * 0.55;

  // Milky cream highlight
  float milk = smoothstep(0.55, 0.90,
    fbm(swirled * 1.7 + r * 0.6 + vec2(0.0, tCrema * 0.5)));
  vCrema += milk * 0.26;

  // Vignette
  float vig = smoothstep(1.2, 0.2, length(uvCrema));
  vCrema *= vig;

  // Base crema color
  vec3 cremaCol = palette(vCrema);

  // Cursor halo
  float halo = exp(-distCrema * 5.5) * 0.10;
  float velMag = length(u_mouseVel) * 15.0;
  float haloFade = 1.0 - clamp(velMag, 0.0, 0.85);
  cremaCol += vec3(0.95, 0.65, 0.25) * halo * haloFade;

  // Apply ripple sheen to crema
  cremaCol = applyRippleSheen(cremaCol, distortedUv);

  // Edge dark mask
  vec3 edgeDark = vec3(0.024, 0.012, 0.000);
  float mask = pow(smoothstep(0.88, 0.20, length(uvCrema)), 0.6);
  cremaCol = mix(edgeDark, cremaCol, mask);

  // Film grain to crema
  float grain = (fract(sin(dot(
    distortedUv * u_res,
    vec2(12.9898, 78.233)
  )) * 43758.5453) - 0.5) * 0.02;
  cremaCol += vec3(grain);

  // ── Edge Feathering & Wipe Transition (Using Distorted UV) ───────────────────
  vec2 stDistorted = vec2(distortedUv.x * aspect, distortedUv.y);

  // Distorted organic wave boundary
  float waveDist = sin(stDistorted.x * 5.0 + u_time * 1.5) * 0.04
                 + cos(stDistorted.x * 12.0 - u_time * 2.2) * 0.015
                 + sin(stDistorted.x * 22.0 + u_time * 3.0) * 0.006;

  // Distorted threshold noise
  float thresholdNoiseDist = fbm(stDistorted * 4.0 + vec2(0.0, u_time * 0.4)) * 0.05;
  float thresholdDist = distortedUv.y - waveDist - thresholdNoiseDist;

  // Edge Feathering (ultra-soft feathered transition)
  float edgeWidth = 0.14;
  float microNoise = noise(stDistorted * 30.0 + vec2(0.0, u_time * 0.8)) * 0.025;
  float factor = smoothstep(adjustedScroll - edgeWidth - microNoise, adjustedScroll + edgeWidth + microNoise, thresholdDist);

  // Localized liquid distortion mask for final glow
  float finalBoundaryMask = smoothstep(0.22, 0.0, abs(thresholdDist - adjustedScroll));

  // Target transparent color to reveal what's behind
  vec4 colTo = vec4(u_color_to, 0.0);

  // Glow boundary sheen (amber crema color)
  vec3 edgeColor = vec3(0.96, 0.72, 0.28);
  float borderSheen = smoothstep(0.08, 0.0, abs(thresholdDist - adjustedScroll)) * finalBoundaryMask;

  // Blend target transparent color with procedural crema color
  vec4 finalCol = mix(colTo, vec4(cremaCol, 1.0), factor);
  finalCol.rgb += edgeColor * borderSheen * 0.45;
  
  // Ensure the glowing edge has alpha so it is visible
  finalCol.a = clamp(finalCol.a + borderSheen * 0.8, 0.0, 1.0);

  gl_FragColor = finalCol;
}
