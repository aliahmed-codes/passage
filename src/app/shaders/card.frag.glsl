uniform sampler2D uMap;
uniform vec2 uCover;
uniform float uLight;
uniform float uBlur;
uniform float uSmear;
uniform float uHover;
uniform float uTime;

varying vec2 vUv;

float luma(vec2 uv) {
  return dot(texture2D(uMap, uv, uBlur * 4.0).rgb, vec3(0.299, 0.587, 0.114));
}

float noise(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = (vUv - 0.5) * uCover * (1.0 - uHover * 0.06) + 0.5;
  float tone = luma(uv);

  float spread = uBlur * 0.022;
  if (spread > 0.001) {
    tone += luma(uv + vec2(spread, spread));
    tone += luma(uv + vec2(-spread, spread));
    tone += luma(uv + vec2(spread, -spread));
    tone += luma(uv - vec2(spread, spread));
    tone /= 5.0;
  }

  if (uSmear > 0.001) {
    tone = tone * 0.4 + luma(uv + vec2(0.0, uSmear)) * 0.3 + luma(uv - vec2(0.0, uSmear)) * 0.3;
  }

  tone = clamp((tone - 0.5) * 1.08 + 0.5 + uHover * 0.08, 0.0, 1.0);
  tone += (noise(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.06;

  vec2 edge = min(vUv, 1.0 - vUv) * vec2(1.7, 2.1);
  float border = 1.0 - smoothstep(0.018, 0.024, min(edge.x, edge.y));
  tone = mix(tone, 0.82, border * (1.0 - uBlur));

  gl_FragColor = vec4(vec3(tone) * uLight, 1.0);
}
