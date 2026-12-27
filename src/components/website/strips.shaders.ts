/*
 * Nine strips of clear violet glass that take the shape of whatever a page is about. Every strip is the same small grid of points,
 * and a shape is only a rule for where a point goes. So any shape can turn into any other.
 *
 * `i` is the strip, 0 to 8, and `c` the same from -1 to 1. `s` runs along a strip from 0 to 1, `v` across it from
 * -1 to 1.
 */
export const SHAPES = ["ribbon", "columns", "ring", "globe", "candles", "weave", "orbit", "sound", "stairs", "book", "rope", "knot", "bloom"] as const;
export type Shape = (typeof SHAPES)[number];

export const STRIPS = 9;

export const STRIPS_VERTEX = `#version 300 es
precision highp float;
in vec2 aAt;
uniform float uTime;
uniform float uMix;
uniform float uAspect;
uniform int uFrom;
uniform int uTo;
/** Where the shape stands on the canvas, and how large. */
uniform vec3 uPlace;
uniform vec2 uTilt;
/** Where a hand rests on the ribbon: along it, across it from -1 to 1, and how far it presses. */
uniform vec3 uTouch;
uniform sampler2D uWater;
out vec3 vNormal;
out vec3 vPoint;
out float vAlong;
out vec2 vEarth;
out vec2 vVeins;
out float vGlobe;
out float vSilk;

const float PI = 3.14159265;
const float EYE = 5.2;

mat2 turn(float a) { float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }
float hash(float n) { return fract(sin(n * 91.7) * 4371.5); }

/** A rod closed at both ends, so a strip can wrap round into a column. */
float closed(float s, float soft) { return sqrt(clamp(1.0 - pow(max(0.0, abs(s * 2.0 - 1.0) - 1.0 + soft) / soft, 2.0), 0.0, 1.0)); }

vec3 ribbon(float i, float s, float v) {
  float w = (i + 0.5 + v * 0.5) / 4.5 - 1.0;
  float t = uTime * 0.10;
  float x = (s * 2.0 - 1.0) * 4.6;
  // It opens up toward the sides, where nothing stands in its way. The function ribbonAt in strips.ts repeats this rule.
  float aside = smoothstep(1.2, 3.6, abs(x));
  float middle = 0.36 * sin(x * 0.95 + t) + 0.13 * sin(x * 1.9 - t * 0.8) + 0.30 * aside;
  float wide = 0.70 + 0.16 * sin(x * 1.15 - t * 0.7) + 0.62 * aside;
  float twist = 0.90 * sin(x * 0.8 + t * 0.9) * (1.0 - 0.45 * aside) + 0.42 * sin(x * 1.5 - t * 0.6) + w * 0.6;
  float fold = 0.10 * sin(w * 4.2 + x * 1.6 + t * 2.0) + 0.05 * sin(w * 7.0 - x * 2.3 - t * 1.4);
  // The waves people make lift it off its own surface, and a hand presses it in. Only the part under the hand gives way.
  float lift = textureLod(uWater, vec2(s, w * 0.5 + 0.5), 0.0).r;
  vec2 off = vec2((x - uTouch.x) / 0.46, (w - uTouch.y) * wide / 0.32);
  lift += uTouch.z * exp(-dot(off, off));
  fold += lift * 0.75;
  return vec3(x, middle + w * wide * cos(twist) - fold * sin(twist) + lift * 0.62, w * wide * sin(twist) + fold * cos(twist));
}

vec3 columns(float i, float s, float v) {
  float c = i / 4.0 - 1.0;
  float tall = 0.62 + 1.25 * pow(i / 8.0, 1.25) + 0.24 * sin(i * 2.4 + 0.6) + 0.05 * sin(uTime * 0.7 + i * 1.7);
  float r = 0.118 * closed(s, 0.12 / tall);
  float a = v * PI;
  vec3 p = vec3(c * 1.36 + r * sin(a), -0.95 + tall * s, r * cos(a));
  p.xz *= turn(0.42 + 0.06 * sin(uTime * 0.25));
  p.yz *= turn(-0.16);
  return p;
}

vec3 ring(float i, float s, float v) {
  // The parts of a whole, each a different size.
  float from = 0.0, part = 0.0;
  for (float k = 0.0; k <= i; k++) { from += part; part = (0.6 + 1.1 * hash(k + 3.0)) / 9.9; }
  float a = (from + part * mix(0.03, 0.97, s)) * 2.0 * PI + uTime * 0.12;
  float r = 0.25 * closed(s, 0.16);
  float b = v * PI;
  vec3 p = vec3(cos(a) * (0.98 + r * cos(b)), sin(a) * (0.98 + r * cos(b)), r * sin(b));
  p.yz *= turn(-0.85);
  p.xy *= turn(0.22);
  return p;
}

vec3 globe(float i, float s, float v) {
  float around = (i + 0.5 + v * 0.5) / 9.0 * 2.0 * PI + 1.9;
  float up = (s - 0.5) * PI;
  vec3 p = 1.14 * vec3(cos(up) * sin(around + uTime * 0.13), sin(up), cos(up) * cos(around + uTime * 0.13));
  // Seen whole, the globe leans to show the north. Up close only its top shows, so it leans back to Europe and America.
  p.xy *= turn(0.30);
  p.yz *= turn(mix(-0.42, 0.22, smoothstep(1.3, 2.1, uPlace.z)));
  return p;
}

vec3 candles(float i, float s, float v) {
  float c = i / 4.0 - 1.0;
  float t = uTime * 0.35;
  float base = -0.42 + 0.92 * (i / 8.0) + 0.30 * sin(i * 1.55 + 0.4) + 0.05 * sin(t * 2.0 + i * 2.1);
  float tall = 0.62 + 0.42 * hash(i + 7.0) + 0.06 * sin(t * 3.0 + i);
  float body = smoothstep(0.225, 0.255, s) * (1.0 - smoothstep(0.745, 0.775, s));
  float r = mix(0.012, 0.115, body);
  float a = v * PI;
  vec3 p = vec3(c * 1.42 + r * sin(a), base + (s - 0.5) * tall, r * cos(a));
  p.xz *= turn(0.34 + 0.06 * sin(uTime * 0.25));
  p.yz *= turn(-0.12);
  return p;
}

vec3 weave(float i, float s, float v) {
  // Loose threads on the left pass through one point and come out in order.
  float c = i / 4.0 - 1.0;
  float x = (s * 2.0 - 1.0) * 3.4;
  float t = uTime * 0.5;
  float open = smoothstep(0.12, 1.9, abs(x));
  float loose = smoothstep(0.1, 1.6, -x);
  float wild = (0.46 * sin(x * 1.7 + i * 2.3 - t) + 0.24 * sin(x * 3.1 - i * 1.4 - t * 1.3)) * loose;
  float a = (1.0 - open) * (3.2 * x + t) + loose * (1.4 * sin(x * 1.3 + i * 1.9 - t * 0.6));
  float wide = mix(0.045, 0.082, open);
  float deep = loose * 0.55 * sin(x * 1.2 + i * 1.1 - t * 0.7) + (1.0 - open) * 0.10 * sin(a + i * 0.7);
  return vec3(x, c * (0.05 + 0.92 * open) + wild + wide * v * cos(a), deep + wide * v * sin(a));
}

vec3 orbit(float i, float s, float v) {
  // Rings inside rings, each guarding the one within.
  float r = 0.26 + i * 0.118;
  float a = s * 2.0 * PI;
  vec3 p = vec3(cos(a) * r, v * 0.052, sin(a) * r);
  float t = uTime * 0.22;
  p.xy *= turn(0.9 * sin(i * 0.52 + t));
  p.yz *= turn(i * 0.42 + t * (0.6 + 0.08 * i));
  p.xz *= turn(0.3 * i);
  return p;
}

vec3 sound(float i, float s, float v) {
  float c = i / 4.0 - 1.0;
  float x = (s * 2.0 - 1.0) * 2.7;
  float t = uTime * 1.1;
  float near = exp(-x * x * 0.62);
  float talk = 0.62 + 0.38 * sin(uTime * 0.9) * sin(uTime * 0.37 + 1.0);
  float wave = near * talk * (0.72 * c * sin(x * 3.1 - t + c * 1.2) + 0.34 * sin(x * 5.3 - t * 1.4 + c * 2.6));
  return vec3(x, wave + v * (0.014 + 0.045 * near), c * 0.42 + 0.10 * near * sin(x * 2.0 + t * 0.5 + i));
}

vec3 stairs(float i, float s, float v) {
  // One long ribbon folded into steps: a riser, then a tread.
  float rise = 0.205, run = 0.26;
  float w = v * 0.5 + 0.5;
  float up = min(w * 2.0, 1.0), on = max(w * 2.0 - 1.0, 0.0);
  float wave = 0.03 * sin(uTime * 0.7 - i * 0.55);
  vec3 p = vec3((i - 4.5 + on) * run, (i - 4.5 + up) * rise + wave, (s - 0.5) * 1.5);
  p.xz *= turn(-0.62 + 0.07 * sin(uTime * 0.25));
  p.yz *= turn(0.42);
  return p + vec3(0.0, 0.05, 0.0);
}

vec3 book(float i, float s, float v) {
  // Sheets held at the spine, turning one after another.
  float t = uTime * 0.4;
  float a = mix(0.10, PI - 0.10, i / 8.0) + 0.05 * sin(t + i * 0.6);
  float bend = (a - PI * 0.5) * 0.62 * s * s;
  float r = 1.28 * s;
  vec3 p = vec3(cos(a + bend) * r, v * 0.86, sin(a + bend) * r - 0.35);
  p.yz *= turn(0.62);
  p.xz *= turn(0.18 * sin(uTime * 0.2));
  return p + vec3(0.0, -0.22, 0.0);
}

vec3 rope(float i, float s, float v) {
  float x = (s * 2.0 - 1.0) * 3.6;
  float a = x * 1.75 + i * 2.0 * PI / 9.0 + uTime * 0.35;
  float r = 0.44 + 0.05 * sin(x * 0.8 + uTime * 0.3);
  float b = v * 0.37;
  vec3 p = vec3(x, r * cos(a + b), r * sin(a + b));
  p.xy *= turn(0.24);
  return p;
}

vec3 path(float a) {
  return vec3(sin(a) + 2.0 * sin(2.0 * a), cos(a) - 2.0 * cos(2.0 * a), -1.35 * sin(3.0 * a)) * 0.40;
}

vec3 knot(float i, float s, float v) {
  // One tight knot, made of all nine strips.
  float a = s * 2.0 * PI + uTime * 0.05;
  vec3 middle = path(a);
  vec3 along = normalize(path(a + 0.01) - middle);
  vec3 side = normalize(cross(along, vec3(0.0, 0.0, 1.0)));
  float b = (i + v * 0.5) / 9.0 * 2.0 * PI + a * 3.0 + uTime * 0.2;
  vec3 p = middle + 0.225 * (cos(b) * side + sin(b) * cross(side, along));
  p.xz *= turn(0.35 * sin(uTime * 0.22));
  p.yz *= turn(0.25);
  return p;
}

vec3 bloom(float i, float s, float v) {
  // Nine petals that open and close a little.
  float open = 0.92 + 0.10 * sin(uTime * 0.6 + i * 0.35);
  float wide = 0.46 * pow(sin(PI * pow(s, 0.72)), 0.8) + 0.004;
  float up = s * 1.28;
  vec3 p = vec3(v * wide, up * sin(open * (0.35 + s)), up * cos(open * (0.35 + s)) - 0.10 * v * v * wide - 0.20);
  p.xy *= turn(i * 2.0 * PI / 9.0 + uTime * 0.09);
  p.z += 0.02 * mod(i, 2.0);
  p.yz *= turn(-0.72);
  return p;
}

vec3 shape(int kind, float i, float s, float v) {
  if (kind == 0) return ribbon(i, s, v);
  if (kind == 1) return columns(i, s, v);
  if (kind == 2) return ring(i, s, v);
  if (kind == 3) return globe(i, s, v);
  if (kind == 4) return candles(i, s, v);
  if (kind == 5) return weave(i, s, v);
  if (kind == 6) return orbit(i, s, v);
  if (kind == 7) return sound(i, s, v);
  if (kind == 8) return stairs(i, s, v);
  if (kind == 9) return book(i, s, v);
  if (kind == 10) return rope(i, s, v);
  if (kind == 11) return knot(i, s, v);
  return bloom(i, s, v);
}

/** Two angles that place the veins of light: round the shape, and along it. A closed shape needs both to go full circle. */
vec2 veins(int kind, float i, float s, float v) {
  float round_ = (i + v * 0.5) / 9.0 * 2.0 * PI, along = s * 2.0 * PI;
  if (kind == 1 || kind == 2 || kind == 4) return vec2(i * 2.4 + 0.8 * sin(v * PI), along * 0.24);
  if (kind == 5 || kind == 7) return vec2(round_ * 2.0, along * 0.36);
  if (kind == 8) return vec2(round_, along * 0.22);
  if (kind == 9 || kind == 12) return vec2(round_ * 2.0, along * 0.3);
  return vec2(round_, along);
}

/** The strips change shape one after another, so the eye can follow. */
float change(float i) {
  float m = clamp(uMix * 1.5 - 0.5 * i / 8.0, 0.0, 1.0);
  return m * m * (3.0 - 2.0 * m);
}

vec3 at(float i, float s, float v, float m) {
  if (m <= 0.0) return shape(uFrom, i, s, v);
  if (m >= 1.0) return shape(uTo, i, s, v);
  return mix(shape(uFrom, i, s, v), shape(uTo, i, s, v), m);
}

void main() {
  float i = float(gl_InstanceID);
  float s = aAt.x, v = aAt.y;
  float m = change(i);
  vec3 p = at(i, s, v, m);
  float ds = s > 0.5 ? -0.004 : 0.004, dv = v > 0.0 ? -0.03 : 0.03;
  vec3 n = cross(at(i, s + ds, v, m) - p, at(i, s, v + dv, m) - p) * sign(ds * dv);

  // A shape turns with the pointer. The ribbon stays where it is, and answers only where it is touched.
  float silk = (uFrom == 0 ? 1.0 - m : 0.0) + (uTo == 0 ? m : 0.0);
  mat2 yaw = turn(uTilt.x * 0.42 * (1.0 - silk)), pitch = turn(-uTilt.y * 0.24 * (1.0 - silk));
  p.xz *= yaw; n.xz *= yaw;
  p.yz *= pitch; n.yz *= pitch;

  vNormal = n;
  vPoint = p;
  vAlong = s;
  vVeins = mix(veins(uFrom, i, s, v), veins(uTo, i, s, v), m);
  vGlobe = (uFrom == 3 ? 1.0 - m : 0.0) + (uTo == 3 ? m : 0.0);
  vSilk = silk;
  vEarth = vec2((i + 0.5 + v * 0.5) / 9.0, s);
  // Color runs with the waves.
  vVeins.y += vSilk * 1.5 * textureLod(uWater, vec2(s, (i + 0.5 + v * 0.5) / 9.0), 0.0).r;

  float away = EYE - p.z * uPlace.z;
  gl_Position = vec4((p.x * uPlace.z * 2.9) / uAspect + uPlace.x * away, p.y * uPlace.z * 2.9 + uPlace.y * away, (away - 2.0) * 1.35 - away * 0.35, away);
}`;

export const STRIPS_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vPoint;
in float vAlong;
in vec2 vEarth;
in vec2 vVeins;
in float vGlobe;
in float vSilk;
uniform float uTime;
uniform float uFade;
uniform float uVeil;
uniform float uEnds;
uniform float uAspect;
uniform vec2 uSize;
uniform vec2 uLight;
uniform bool uBehind;
uniform sampler2D uLand;
uniform vec3 uPlace;
out vec4 color;

/** From clear glass to deep violet. */
vec3 tint(float x) {
  x = clamp(x, 0.0, 1.0);
  vec3 c = mix(vec3(0.87, 0.84, 1.0), vec3(0.69, 0.61, 1.0), smoothstep(0.0, 0.40, x));
  c = mix(c, vec3(0.48, 0.34, 1.0), smoothstep(0.34, 0.66, x));
  return mix(c, vec3(0.34, 0.17, 0.92), smoothstep(0.62, 1.0, x));
}

void main() {
  float s = vAlong;
  vec2 share = gl_FragCoord.xy / uSize;
  // Where words stand on the left, a shape as wide as the screen starts beside them. Its ends dissolve.
  float seen = uFade * mix(1.0, smoothstep(0.42, 0.80, share.x), uVeil);
  seen *= mix(1.0, smoothstep(0.0, 0.14, s) * smoothstep(1.0, 0.86, s), uEnds);
  if (seen < 0.004) discard;

  vec3 eye = normalize(vec3(0.0, 0.0, 5.2) - vPoint);
  vec3 n = normalize(vNormal);
  float facing = dot(n, eye);
  if (facing < 0.0) n = -n;
  facing = abs(facing);
  float lamp = 0.5 + 0.5 * dot(n, normalize(vec3(-0.55, 0.72, 0.42)));
  float rim = pow(1.0 - facing, 2.2);

  // Veins of color in clear glass.
  float t = uTime * 0.26;
  float a = vVeins.x, b = vVeins.y;
  float fold = 0.62 * sin(a + 2.0 * b + t) + 0.34 * sin(2.0 * a - 3.0 * b - t * 0.8 + 1.1) + 0.15 * sin(3.0 * a + 5.0 * b + t * 0.6);
  float lines = mix(0.5 + 0.5 * sin(fold * 30.0), 0.5, smoothstep(0.9, 2.6, fwidth(fold * 30.0)));
  float vein = pow(0.5 + 0.5 * sin(fold * 2.9 + a + b + t * 0.5), 1.5);

  vec3 c = tint(0.10 + 0.62 * vein + 0.24 * (1.0 - lamp));
  c = mix(c, vec3(1.0, 0.74, 0.95), 0.46 * lamp * lamp * vein);
  c = mix(c, vec3(1.0), 0.30 * lines * (0.35 + 0.65 * lamp));
  c = mix(c, vec3(0.33, 0.18, 0.90), 0.62 * rim);
  c = mix(c, vec3(1.0), 0.85 * pow(lamp, 22.0));
  float body = clamp(0.26 + 0.40 * vein + 0.10 * lines + 0.50 * rim, 0.0, 0.94);

  // The ribbon is one smooth sheet of glass: no lines in it, only soft color, a bright fold and a clear edge.
  vec3 silk = tint(0.16 + 0.44 * vein + 0.22 * (1.0 - lamp));
  silk = mix(silk, vec3(1.0, 0.72, 0.94), 0.55 * lamp * lamp * vein);
  silk = mix(silk, vec3(0.38, 0.22, 0.95), 0.5 * rim);
  silk = mix(silk, vec3(1.0), 0.8 * pow(lamp, 16.0));
  c = mix(c, silk, vSilk);
  body = mix(body, clamp(0.12 + 0.24 * vein + 0.36 * rim + 0.26 * pow(lamp, 16.0), 0.0, 0.8), vSilk);

  if (vGlobe > 0.0) {
    // Land in violet dots on a clear sphere. They get finer when the globe is close.
    float rows = uPlace.z > 1.4 ? 170.0 : 100.0;
    float up = vEarth.y * rows;
    float row = floor(up);
    float around = floor(rows * 2.0 * max(0.12, cos(((row + 0.5) / rows - 0.5) * 3.14159265)));
    vec2 cell = vec2(fract(vEarth.x * around), fract(up)) - 0.5;
    vec2 middle = vec2((floor(vEarth.x * around) + 0.5) / around, (row + 0.5) / rows);
    float land = texture(uLand, vec2(middle.x, 1.0 - middle.y)).r;
    float soft = max(fwidth(up), 0.02);
    float dot_ = (1.0 - smoothstep(0.34 - soft * 0.5, 0.34 + soft * 0.5, length(cell))) * smoothstep(0.4, 0.6, land);
    vec3 sea = mix(tint(0.10 + 0.30 * (1.0 - lamp)), vec3(0.40, 0.25, 0.95), 0.7 * pow(1.0 - facing, 3.0));
    c = mix(c, mix(sea, mix(vec3(0.33, 0.17, 0.90), vec3(0.62, 0.34, 1.0), lamp), dot_), vGlobe);
    body = mix(body, max(dot_ * 0.92, 0.20 + 0.60 * rim), vGlobe);
  }

  // Mist drifts over the shape and hides part of it. A soft light, which follows the pointer, finds it again.
  vec2 at = (share * 2.0 - 1.0) * vec2(uAspect, 1.0);
  float mist = 0.5 + 0.25 * sin(at.x * 1.4 + t + 1.8 * sin(at.y * 1.3 - t * 0.7)) + 0.25 * sin(at.y * 1.9 - t * 0.9 + 1.5 * sin(at.x * 0.9 + t * 0.5));
  vec2 off = at - uLight;
  float found = 0.44 + 0.44 * mist + 0.46 * exp(-dot(off, off) * 1.1);
  body *= min(found, 1.0) * mix(0.45, 1.0, smoothstep(-1.4, 0.4, vPoint.z));

  // The far side shows faintly through the near one.
  float cover = body * seen * (uBehind ? mix(0.42, 0.6, vSilk) : 1.0);
  color = vec4(clamp(c, 0.0, 1.0) * cover, cover);
}`;
