/** The silk ribbon on the violet band that closes every website page, drawn by `ribbon.ts`. */
export const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const COMMON = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uTime;
out vec4 color;

vec3 purple(float x) {
  x = clamp(x, 0.0, 1.0);
  vec3 c = mix(vec3(0.17, 0.08, 0.66), vec3(0.27, 0.15, 0.84), smoothstep(0.0, 0.3, x));
  c = mix(c, vec3(0.46, 0.33, 1.0), smoothstep(0.25, 0.52, x));
  c = mix(c, vec3(0.68, 0.50, 1.0), smoothstep(0.5, 0.68, x));
  c = mix(c, vec3(0.94, 0.70, 0.99), smoothstep(0.66, 0.82, x));
  return mix(c, vec3(0.96, 0.94, 1.0), smoothstep(0.82, 1.0, x));
}
`;

export const RIBBON = `${COMMON}
void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uSize) / uSize.y;
  float reach = uSize.x / uSize.y;
  float across = uv.x / reach;
  // A narrow screen sees less of the wave, so it is squeezed a little to keep its shape.
  float x = uv.x * mix(1.7, 1.15, smoothstep(0.5, 2.6, reach));
  float t = uTime * 0.2;
  vec4 sum = vec4(0.0);

  for (float k = 0.0; k < 3.0; k++) {
    float a = x * 1.05 + t + k * 0.55;
    float b = x * 2.0 - t * 0.7 + k * 1.3;
    float middle = 0.36 * sin(a - 0.35) + 0.12 * sin(b) + across * 0.52 - 0.06 + (k - 1.0) * 0.08;
    float slope = 0.38 * cos(a - 0.35) + 0.24 * cos(b) + 0.2;
    float width = (0.23 + 0.12 * sin(x * 1.25 - t * 0.6 + k * 1.9)) * sqrt(1.0 + slope * slope);
    float v = (uv.y - middle) / width;
    float soft = fwidth(v) * 1.2;
    float cover = 1.0 - smoothstep(1.0 - soft, 1.0, abs(v));
    if (cover <= 0.0) continue;

    float fold = v * 1.5 + 0.55 * sin(x * 1.7 + v * 2.2 + t * 1.4 + k) + 0.22 * sin(x * 4.1 - v * 3.0 - t);
    float lines = 0.5 + 0.5 * sin(fold * 34.0);
    float light = 0.5 + 0.5 * sin(fold * 2.3 + x * 0.9 + k * 2.0);
    vec3 c = purple(0.08 + 0.80 * light);
    c *= 0.70 + 0.34 * lines;
    c += vec3(0.86, 0.76, 1.0) * pow(light, 9.0) * 0.35;
    c += vec3(0.80, 0.70, 1.0) * smoothstep(0.90, 0.985, abs(v)) * 0.40;
    c *= 0.66 + 0.34 * (0.5 + 0.5 * cos(v * 1.9 - 0.7));
    float alpha = cover * (k < 0.5 ? 0.60 : k < 1.5 ? 0.74 : 0.86);
    sum = vec4(c * alpha, alpha) + sum * (1.0 - alpha);
  }
  color = clamp(sum, 0.0, 1.0);
}`;
