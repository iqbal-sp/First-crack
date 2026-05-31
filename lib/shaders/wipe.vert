// wipe.vert
// Standard pass-through vertex shader for full-screen plane projection

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position, 1.0);
}
