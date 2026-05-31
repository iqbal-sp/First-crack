// ripple.chunk.glsl
// Di-inject ke dalam crema.frag sebelum compile.
// Handles up to 12 simultaneous ripples with advanced organic fluid physics.
// u_res harus sudah di-declare di crema.frag sebelum chunk ini.

uniform vec4  u_ripples[12];
uniform float u_rippleStrength;
uniform float u_rippleFreq;
uniform float u_rippleSpeed;
uniform float u_rippleDecay;
uniform float u_rippleEnabled;

// ── Ultra-lightweight self-contained Value Noise for wavefront distortion ────
float rippleHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float rippleNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = rippleHash(i);
  float b = rippleHash(i + vec2(1.0, 0.0));
  float c = rippleHash(i + vec2(0.0, 1.0));
  float d = rippleHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec2 rippleDisplace(vec2 uv01) {
  if (u_rippleEnabled < 0.5) return vec2(0.0);
  float aspect = u_res.x / u_res.y;
  vec2 p = vec2(uv01.x * aspect, uv01.y);
  vec2 disp = vec2(0.0);
  
  for (int i = 0; i < 12; i++) {
    vec4  r       = u_ripples[i];
    float rActive = step(0.001, r.w);
    vec2  rp      = vec2(r.x * aspect, r.y);
    vec2  dv      = p - rp;
    
    // Wavefront distortion: Warps the circle organically as it expands
    float warpStr = 0.025 * smoothstep(0.0, 1.0, r.z);
    float warp = (rippleNoise(p * 12.0 + vec2(r.z * 1.5)) - 0.5) * warpStr;
    float dist = length(dv) + warp + 0.008;

    // Packet Diffusion: Ring envelope spreads out and softens over time
    float ringFront = r.z * (u_rippleSpeed * 0.05);
    float ringWidth = 80.0 / (1.0 + r.z * 1.8);
    float ringMask  = exp(-pow(dist - ringFront, 2.0) * ringWidth);

    // Viscosity-based Dual Decay: Blends sharp decay with long-lasting swells
    float decay      = exp(-r.z * u_rippleDecay * 1.25);
    float swellDecay = exp(-r.z * u_rippleDecay * 0.45);
    float radialFalloff = exp(-dist * 2.5);
    
    // Wave Dispersion: Frequency stretches and propagation slows down over time
    float dynamicFreq  = u_rippleFreq / (1.0 + r.z * 0.20);
    float dynamicSpeed = u_rippleSpeed * (1.0 - r.z * 0.06);
    float phase        = dist * dynamicFreq - r.z * dynamicSpeed;
    
    float wave         = cos(phase) * radialFalloff * mix(decay, swellDecay, 0.35) * r.w * rActive;
    wave *= ringMask;
    
    float innerMask = smoothstep(0.0, 0.05, dist);
    wave *= innerMask;

    disp += (dv / (length(dv) + 1e-5)) * wave * 0.05 * u_rippleStrength;
  }
  return disp;
}

float rippleHighlight(vec2 uv01) {
  if (u_rippleEnabled < 0.5) return 0.0;
  float aspect = u_res.x / u_res.y;
  vec2 p = vec2(uv01.x * aspect, uv01.y);
  float h = 0.0;
  
  for (int i = 0; i < 12; i++) {
    vec4  r       = u_ripples[i];
    float rActive = step(0.001, r.w);
    vec2  rp      = vec2(r.x * aspect, r.y);
    vec2  dv      = p - rp;
    
    // Wavefront distortion (identical to keep displacement & highlights in sync)
    float warpStr = 0.025 * smoothstep(0.0, 1.0, r.z);
    float warp = (rippleNoise(p * 12.0 + vec2(r.z * 1.5)) - 0.5) * warpStr;
    float dist = length(dv) + warp + 1e-5;

    float centerMask = smoothstep(0.0, 0.04, dist);
    
    // Packet Diffusion
    float ringFront  = r.z * (u_rippleSpeed * 0.05);
    float ringWidth  = 100.0 / (1.0 + r.z * 1.8);
    float ringMask   = exp(-pow(dist - ringFront, 2.0) * ringWidth);

    // Viscosity-based Dual Decay
    float decay      = exp(-r.z * u_rippleDecay * 1.25);
    float swellDecay = exp(-r.z * u_rippleDecay * 0.45);
    float falloff    = exp(-dist * 3.0);
    
    // Wave Dispersion
    float dynamicFreq  = u_rippleFreq / (1.0 + r.z * 0.20);
    float dynamicSpeed = u_rippleSpeed * (1.0 - r.z * 0.06);
    float phase        = dist * dynamicFreq - r.z * dynamicSpeed;

    h += sin(phase) * falloff * mix(decay, swellDecay, 0.35) * r.w * rActive * centerMask * ringMask;
  }
  return h;
}

vec3 applyRippleSheen(vec3 col, vec2 uv01) {
  float rh = rippleHighlight(uv01);
  col += vec3(1.00, 0.86, 0.55) * smoothstep(0.10, 0.60,  rh) * 0.22;
  col += vec3(1.00, 0.96, 0.82) * smoothstep(0.45, 0.75,  rh) * 0.18;
  col *= 1.0 - smoothstep(0.10, 0.55, -rh) * 0.18;
  return col;
}
