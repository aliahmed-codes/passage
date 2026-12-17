uniform float uBend;

varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 point = position;
  point.z += sin(uv.x * 3.14159265) * uBend - cos(uv.y * 3.14159265) * uBend * 0.35;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
}
