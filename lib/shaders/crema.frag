// crema.frag
// Single-pass procedural fluid shader.
// Ported dari Shader_Wallpapers.html — shader logic only.
// Content (title, HUD, clock) ada di Hero.tsx terpisah.
//
// PARAMETERS yang bisa diedit manual ada di CremaScene.tsx
// sebagai konstanta JS, bukan uniform yang berubah runtime.

precision highp float;

uniform vec2  u_res;
uniform float u_time;
uniform vec2  u_mouse;
uniform vec2  u_mouseVel;
uniform float u_click;
uniform vec2  u_clickPos;
uniform float u_clickAge;

// fluid controls — di-set dari SHADER_PARAMS di CremaScene.tsx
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
// Edit nilai ini untuk mengubah warna keseluruhan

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

// ─────────────────────────────────────────────────────────────────────────────

void main() {
  // UV in 0-1 range (for ripple system)
  vec2 uv01 = vUv;

  // UV centered, aspect-corrected — TANPA displacement dulu (untuk swirl bersih)
  vec2 uv = (vUv * u_res - 0.5 * u_res) / min(u_res.x, u_res.y);

  // Mouse and click positions in same space
  vec2 m  = (u_mouse    * u_res - 0.5 * u_res) / min(u_res.x, u_res.y);
  vec2 cp = (u_clickPos * u_res - 0.5 * u_res) / min(u_res.x, u_res.y);

  // Base time with flow speed
  float t = u_time * 0.08 * u_flowSpeed;

  // Directional drift
  vec2 flowDir = vec2(cos(u_flowAngle), sin(u_flowAngle));

  // Bug #2 fix: Swirl dihitung dari uv BERSIH (sebelum ripple displacement)
  // Mencegah non-linear swirl amplification di edge ripple wave
  vec2 d = uv - m;
  float dist = length(d);
  float pull = min(u_swirlStr / (dist * dist + 0.25), 2.5);
  float ang = pull * 0.6 + t * 0.5;
  float sv = sin(ang), cv = cos(ang);
  vec2 swirled = m + mat2(cv, -sv, sv, cv) * d;

  // Ripple displacement diterapkan SETELAH swirl — ke input FBM, bukan ke swirl base
  vec2 disp = rippleDisplace(uv01);
  swirled += disp * 1.0;

  // Domain warp — 2 levels of FBM warping
  float amp = u_turbulence;
  vec2 q = vec2(
    fbm(swirled + flowDir * t * 0.4 + vec2(0.0,  t)),
    fbm(swirled + flowDir * t * 0.4 + vec2(5.2, -t * 0.7))
  );
  vec2 r = vec2(
    fbm(swirled + amp * 1.7 * q + vec2(1.7, 9.2) + 0.15 * u_mouseVel),
    fbm(swirled + amp * 1.7 * q + vec2(8.3, 2.8) - 0.15 * u_mouseVel)
  );
  float n = fbm(swirled + amp * 3.0 * r);

  // Click shockwave
  float cd   = length(uv - cp);
  float wave = sin(cd * 18.0 - u_clickAge * 14.0)
             * exp(-cd * 2.0) * exp(-u_clickAge * 1.8) * u_click;
  n += wave * 0.35;

  // Crema specks — bright micro-detail
  float specks = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2  g  = swirled * (3.5 + fi * 2.0) + r * 1.2 + vec2(0.0, t * 0.4 + fi);
    float bn = noise(g);
    specks += smoothstep(0.55, 0.78, bn) * (0.35 - fi * 0.08);
  }

  float v = n * 0.55 + 0.45;
  v += specks * 0.55;

  // Milky cream highlight layer
  float milk = smoothstep(0.55, 0.90,
    fbm(swirled * 1.7 + r * 0.6 + vec2(0.0, t * 0.5)));
  v += milk * 0.26;

  // Vignette — dark edges
  float vig = smoothstep(1.2, 0.2, length(uv));
  v *= vig;

  // Map to color palette
  vec3 col = palette(v);

  // Cursor halo — amber glow around mouse
  float halo = exp(-dist * 5.5) * 0.10;
  float velMag = length(u_mouseVel) * 15.0;
  float haloFade = 1.0 - clamp(velMag, 0.0, 0.85);
  col += vec3(0.95, 0.65, 0.25) * halo * haloFade;

  // Apply ripple sheen
  col = applyRippleSheen(col, uv01);

  // Edge mask — bleed background color from edges
  vec3 edgeDark = vec3(0.024, 0.012, 0.000);
  float mask = pow(smoothstep(0.88, 0.20, length(uv)), 0.6);
  col = mix(edgeDark, col, mask);

  // Film grain — subtle texture
  float grain = (fract(sin(dot(
    vUv * u_res,
    vec2(12.9898, 78.233)
  )) * 43758.5453) - 0.5) * 0.02;
  col += grain;

  gl_FragColor = vec4(col, 1.0);
}
