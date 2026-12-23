/*
 * The stage's two programs, in GLSL ES 1.00 so they run on every WebGL context. The story is always dark.
 *
 * SKY draws one full-screen pass. Layers, each skipped when its uniform is zero:
 *   - the violet night, nebula, liquid light and mist, from a tiled noise texture (one fetch per octave, four octaves);
 *   - the globe: dotted land, sunlight, rim, halo, night lights and glass;
 *   - the things the copy names: the Moon, Jupiter, Saturn and the heliopause.
 * A last grade keeps it dark and serious: deep violet blacks, colour held back, light kept for what matters.
 * POINTS draws every particle in one call: calm stars (with a rare, faint glint), stardust that becomes people, arcs,
 * filaments, and Voyager's route with the spacecraft on it.
 */

export const QUAD_VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const SKY_FRAG = `
precision highp float;
#define PI 3.14159265
#define TAU 6.2831853

uniform vec2 uRes;
uniform float uTime;
uniform float uIntro;
uniform vec4 uGlobe;
uniform mat3 uInv;
uniform vec3 uSunW;
uniform vec3 uSunV;
uniform float uSunOn;
uniform float uDim;
uniform float uGlass;
uniform float uCities;
uniform float uDots;
uniform vec3 uFlare;
uniform float uNebula;
uniform float uLiquid;
uniform float uMist;
uniform float uFlash;
uniform float uBeam;
uniform float uScroll;
uniform vec3 uOcean;
uniform vec3 uLand;
uniform vec3 uRim;
uniform vec3 uNebA;
uniform vec3 uNebB;
uniform sampler2D uEarth;
uniform float uEarthReady;
uniform float uDotN;
uniform sampler2D uNoise;
uniform vec4 uMoon;
uniform vec4 uJupiter;
uniform vec4 uSaturn;
uniform vec4 uVeil;

// Value noise from a tiled 256-pixel texture of random values: one lattice cell per unit, interpolated by the sampler.
float noise(vec2 p) {
  return texture2D(uNoise, (p + 0.5) / 256.0).r;
}

float fbm(vec2 p) {
  float v = noise(p) * 0.5;
  v += noise(p * 2.03 + 17.1) * 0.25;
  v += noise(p * 4.01 + 41.7) * 0.125;
  v += noise(p * 8.05 + 73.3) * 0.0625;
  return v * 1.067;
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 q = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  float minRes = min(uRes.x, uRes.y);
  float t = uTime;

  vec3 base = mix(vec3(0.006, 0.004, 0.016), vec3(0.03, 0.016, 0.07), smoothstep(-0.2, 1.1, uv.y));
  base *= 1.0 - 0.5 * dot(q, q);
  vec3 glow = vec3(0.0);

  if (uNebula > 0.001) {
    vec2 np = q * 1.7 + vec2(0.0, uScroll * 1.8);
    float n1 = fbm(np + vec2(t * 0.010, -t * 0.006));
    float n2 = fbm(np * 1.6 + n1 * 1.9 + vec2(-t * 0.008, t * 0.012));
    float neb = smoothstep(0.38, 0.95, n2);
    glow += mix(uNebA, uNebB, smoothstep(0.3, 0.7, n1)) * neb * neb * uNebula * 0.6 * uIntro;
  }

  if (uLiquid > 0.001) {
    vec2 lp = q * 1.25;
    float a = fbm(lp * 1.3 + vec2(t * 0.020, t * 0.015));
    float b = fbm(lp * 1.1 + a * 2.3 + vec2(-t * 0.017, t * 0.010));
    vec3 col = mix(uNebA, uNebB, smoothstep(0.25, 0.75, b));
    col = mix(col, vec3(0.16, 0.85, 0.77), smoothstep(0.62, 0.86, a) * 0.5);
    float caustic = smoothstep(0.43, 0.5, abs(fract(b * 6.0) - 0.5));
    glow += uLiquid * uIntro * (col * (0.15 + 0.85 * smoothstep(0.3, 0.85, b)) * 0.65 + col * caustic * 0.3);
  }

  // Mist: slow, low banks of haze the story moves through.
  if (uMist > 0.001) {
    float m = fbm(q * vec2(1.1, 2.4) + vec2(t * 0.012, uScroll * 2.5));
    float bank = smoothstep(0.42, 0.85, m) * (0.55 + 0.45 * smoothstep(-0.5, 0.3, -q.y));
    glow += mix(vec3(0.3, 0.22, 0.6), vec3(0.42, 0.4, 0.66), m) * bank * uMist * 0.26;
  }

  // A beam of scattered sunlight through Earth, as in the Pale Blue Dot photograph.
  if (uBeam > 0.001) {
    vec2 dir = normalize(vec2(0.86, 0.5));
    float across = dot((frag - uGlobe.xy) / minRes, vec2(-dir.y, dir.x));
    float beam = exp(-pow(across / 0.035, 2.0)) * 0.5 + exp(-pow((across - 0.12) / 0.02, 2.0)) * 0.25 + exp(-pow((across + 0.15) / 0.025, 2.0)) * 0.2;
    glow += vec3(0.95, 0.78, 0.62) * beam * uBeam * 0.22;
  }

  // The heliopause: a shimmering veil where the Sun's wind meets interstellar space.
  if (uVeil.w > 0.001) {
    float d = length(frag - uVeil.xy) - uVeil.z;
    float shimmer = 0.6 + 0.4 * fbm(vec2(atan(frag.y - uVeil.y, frag.x - uVeil.x) * 6.0, t * 0.15));
    float veil = exp(-abs(d) / (minRes * 0.012)) * 0.9 + exp(-max(-d, 0.0) / (minRes * 0.08)) * 0.18 * step(d, 0.0);
    glow += mix(vec3(0.35, 0.55, 1.0), vec3(0.85, 0.5, 1.0), shimmer) * veil * shimmer * uVeil.w;
  }

  if (uJupiter.w > 0.001) {
    vec2 rel = (frag - uJupiter.xy) / uJupiter.z;
    float body = smoothstep(1.0, 0.94, length(rel));
    float bands = 0.75 + 0.25 * sin(rel.y * 9.0 + noise(rel * 3.0) * 2.0);
    vec3 c = mix(vec3(0.95, 0.72, 0.48), vec3(0.75, 0.48, 0.32), 1.0 - bands);
    base = mix(base, c * (0.45 + 0.55 * clamp(0.6 - rel.x * 0.5 + rel.y * 0.2, 0.0, 1.0)), body * uJupiter.w);
    glow += vec3(1.0, 0.7, 0.4) * exp(-max(length(rel) - 1.0, 0.0) * 3.0) * 0.25 * uJupiter.w;
  }
  if (uSaturn.w > 0.001) {
    vec2 rel = (frag - uSaturn.xy) / uSaturn.z;
    float body = smoothstep(1.0, 0.94, length(rel));
    vec2 rr = vec2(rel.x, rel.y * 3.2 + rel.x * 0.5);
    float ring = smoothstep(0.12, 0.0, abs(length(rr) - 1.9)) * (1.0 - body * step(0.0, rel.y));
    base = mix(base, vec3(0.92, 0.82, 0.6) * (0.5 + 0.5 * clamp(0.6 - rel.x * 0.5, 0.0, 1.0)), body * uSaturn.w);
    glow += (vec3(0.95, 0.85, 0.65) * ring * 0.8 + vec3(1.0, 0.85, 0.55) * exp(-max(length(rel) - 1.0, 0.0) * 3.0) * 0.2) * uSaturn.w;
  }

  // The globe.
  vec2 gp = (frag - uGlobe.xy) / uGlobe.z;
  float gd = length(gp);
  float on = uGlobe.w;
  float dimG = 1.0 - 0.6 * uDim;
  vec3 sunDirV = normalize(uSunV + vec3(1e-5));
  if (on > 0.001 && gd < 1.0) {
    vec3 nv = vec3(gp, sqrt(1.0 - gd * gd));
    vec3 nw = uInv * nv;
    float lat = asin(clamp(nw.y, -1.0, 1.0));
    float lon = atan(nw.x, nw.z);
    float ndl = dot(nw, uSunW);
    float day = mix(0.62, smoothstep(-0.12, 0.32, ndl), uSunOn);

    float rows = uDotN * 0.5;
    float latStep = PI / rows;
    float ri = floor((lat + PI * 0.5) / latStep);
    float lat0 = -PI * 0.5 + (ri + 0.5) * latStep;
    float count = max(1.0, floor(uDotN * cos(lat0) + 0.5));
    float lonStep = TAU / count;
    float ci = floor((lon + PI) / lonStep);
    float lon0 = -PI + (ci + 0.5) * lonStep;
    vec2 off = vec2((lon - lon0) * cos(lat) / latStep, (lat - lat0) / latStep);
    float cellPx = uGlobe.z * latStep * max(nv.z, 0.18);
    float soft = 0.75 / max(cellPx, 1.0);
    float dotMask = 1.0 - smoothstep(0.31 - soft, 0.31 + soft, length(off));
    vec4 cell = texture2D(uEarth, vec2((lon0 + PI) / TAU, (lat0 + PI * 0.5) / PI));
    vec4 here = texture2D(uEarth, vec2((lon + PI) / TAU, (lat + PI * 0.5) / PI));
    float ready = uEarthReady;
    float dotted = smoothstep(1.4, 3.2, cellPx) * uDots;
    float land = mix(here.r, step(0.5, cell.r) * dotMask, dotted) * ready;
    float oceanDots = (1.0 - step(0.5, cell.r)) * dotMask * dotted * ready;
    float coast = (1.0 - abs(here.r * 2.0 - 1.0)) * ready;

    vec3 ocean = uOcean * (0.22 + 0.78 * day);
    ocean += uLand * oceanDots * 0.10 * (0.4 + 0.6 * day);
    vec3 col = mix(ocean, uLand * (0.36 + 1.1 * day), land);
    vec3 gg = vec3(0.0);
    gg += uRim * coast * 0.20 * (0.3 + 0.7 * day) * (1.0 - dotted * 0.6);
    float nightSide = 1.0 - smoothstep(-0.18, 0.08, ndl);
    gg += vec3(1.0, 0.62, 0.28) * here.g * ready * nightSide * uCities * uSunOn * 1.6;
    gg += vec3(1.0, 0.56, 0.26) * exp(-pow(ndl / 0.07, 2.0)) * uSunOn * 0.16;
    float fres = pow(1.0 - nv.z, 3.0);
    float sunSide = 0.3 + 0.7 * smoothstep(-0.5, 0.7, dot(normalize(gp + vec2(1e-5)), sunDirV.xy));
    gg += uRim * fres * (0.8 + 1.5 * uSunOn * sunSide);
    if (uGlass > 0.001) {
      vec3 tint = mix(vec3(0.42, 0.29, 1.0), vec3(1.0, 0.42, 0.72), clamp(0.5 - gp.y * 0.6 + gp.x * 0.3, 0.0, 1.0));
      col = mix(col, col * 0.55 + tint * 0.30 * (0.5 + 0.9 * fres), uGlass);
      vec3 L = normalize(vec3(-0.5, 0.62, 0.62));
      float spec = pow(max(dot(reflect(-L, nv), vec3(0.0, 0.0, 1.0)), 0.0), 38.0);
      gg += vec3(1.0, 0.93, 1.0) * spec * 0.7 * uGlass;
      gg += tint * pow(1.0 - nv.z, 1.5) * 0.28 * uGlass;
    }
    float edge = smoothstep(1.0, 1.0 - 1.6 / uGlobe.z, gd) * on;
    base = mix(base, col * dimG, edge);
    glow = mix(glow, glow * 0.12, edge);
    glow += gg * dimG * edge;
  }
  if (on > 0.001 && gd > 0.97) {
    float h = max(gd - 1.0, 0.0);
    float halo = exp(-h * 9.0) * 0.8 + exp(-h * 2.6) * 0.2;
    vec2 dir = gp / max(gd, 1e-4);
    float lit = mix(0.6, 0.2 + 1.15 * smoothstep(-0.5, 0.8, dot(dir, normalize(sunDirV.xy + vec2(1e-5)))), uSunOn);
    glow += uRim * halo * lit * on * dimG * smoothstep(0.97, 1.0, gd);
  }

  if (uMoon.w > 0.001) {
    vec2 rel = (frag - uMoon.xy) / uMoon.z;
    float d = length(rel);
    if (d < 1.0) {
      vec3 n = vec3(rel, sqrt(1.0 - d * d));
      float lit = max(dot(n, normalize(sunDirV + vec3(0.0, 0.0, 0.2))), 0.0);
      float craters = 0.78 + 0.22 * fbm(rel * 5.0 + 3.0);
      vec3 c = vec3(0.82, 0.82, 0.86) * craters * (0.06 + 0.94 * lit);
      base = mix(base, c, smoothstep(1.0, 0.96, d) * uMoon.w);
    }
    glow += vec3(0.75, 0.8, 1.0) * exp(-max(d - 1.0, 0.0) * 6.0) * 0.3 * uMoon.w;
  }

  // The Sun just behind the limb: a core the globe hides, bloom and a streak.
  if (uFlare.z > 0.001) {
    vec2 d = (frag - uFlare.xy) / minRes;
    float r = length(d);
    float inside = (gd < 1.0) ? on : 0.0;
    float core = exp(-r * r * 1100.0) * (1.0 - inside);
    float bloom = exp(-r * 7.5) * 0.45 + exp(-r * 2.4) * 0.10;
    float streak = exp(-abs(d.y) * 170.0) * exp(-abs(d.x) * 2.4) * 0.55;
    glow += (vec3(1.0, 0.93, 0.82) * core * 2.4 + vec3(1.0, 0.70, 0.36) * bloom + vec3(0.72, 0.8, 1.0) * streak) * uFlare.z;
  }

  glow += vec3(0.55, 0.42, 1.0) * uFlash * 0.22 * (1.0 - clamp(length(q) * 0.9, 0.0, 1.0));

  vec3 color = 1.0 - exp(-(base + glow) * 1.4);
  // The grade: colour held back a little, and the shadows tinted violet rather than grey.
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = mix(vec3(luma), color, 0.8);
  color += vec3(0.012, 0.0, 0.03) * (1.0 - smoothstep(0.0, 0.25, luma));
  color += (hash(frag + fract(t)) - 0.5) / 255.0;
  gl_FragColor = vec4(color, 1.0);
}
`;

export const POINTS_VERT = `
precision highp float;
#define PI 3.14159265
#define TAU 6.2831853
attribute vec3 aA;
attribute vec3 aB;
attribute vec4 aM;
uniform vec2 uRes;
uniform vec4 uGlobe;
uniform mat3 uRot;
uniform mat3 uGal;
uniform float uTime;
uniform float uDpr;
uniform float uDim;
uniform float uScroll;
uniform float uMotion;
uniform float uIntro;
uniform vec4 uK;
uniform vec4 uK2;
uniform vec4 uK3;
uniform vec2 uPath[48];
varying vec3 vCol;
varying float vA;
varying float vFlare;

float hidden(vec3 v) {
  return (v.z < 0.0 && dot(v.xy, v.xy) < 1.0) ? 1.0 : 0.0;
}

/** A point on Voyager's route, from 0 at Earth to 1 at the spacecraft today: the route is 48 evenly spaced points. */
vec2 pathAt(float t) {
  float s = clamp(t, 0.0, 1.0) * 47.0;
  int i = int(min(floor(s), 46.0));
  return mix(uPath[i], uPath[i + 1], s - float(i));
}

void main() {
  float kind = aM.x;
  float seed = aM.y;
  float tt = aM.z;
  float w = aM.w;
  vec2 px = vec2(-100.0);
  float size = 2.0;
  float a = 0.0;
  vec3 col = vec3(1.0);
  float flare = 0.0;
  float globeScale = clamp(uGlobe.z / 320.0, 0.55, 1.4);

  if (kind < 0.5) {
    px = (aA.xy * 0.5 + 0.5) * uRes;
    px.y = mod(px.y + uScroll * aA.z * uRes.y * 0.35, uRes.y);
    float tw = 0.85 + 0.15 * sin(uTime * (0.3 + seed * 0.9) + seed * 40.0);
    // Now and then one of the brighter stars glints, faintly: each runs a long cycle of its own, bright for a sliver.
    float cycle = fract(uTime / (18.0 + seed * 24.0) + seed * 7.13);
    flare = smoothstep(0.0, 0.025, cycle) * (1.0 - smoothstep(0.025, 0.07, cycle)) * step(0.82, aB.x) * uMotion;
    float b = aB.x * aB.x;
    a = uK.x * uIntro * (0.12 + 0.55 * b) * mix(0.9, tw, uMotion) * (1.0 + flare * 0.9);
    size = (0.55 + 1.05 * b) * uDpr * (1.0 + flare * 0.6);
    col = mix(vec3(0.7, 0.72, 0.9), vec3(0.78, 0.66, 1.0), aB.y);
  } else if (kind < 1.5) {
    // Stardust: a spiral that condenses onto the globe's land, then becomes people, one point for every three million.
    float f = smoothstep(seed * 0.45, seed * 0.45 + 0.55, uK.z);
    vec3 p = mix(uGal * aA, aB * 1.008, f);
    vec3 v = uRot * p;
    px = uGlobe.xy + v.xy * uGlobe.z;
    float tw = 0.5 + 0.5 * sin(uTime * (1.1 + seed * 2.6) + seed * 60.0);
    float shown = mix(1.0, step(w, uK3.x), uK3.y);
    a = uK.y * (1.0 - hidden(v) * f) * mix(0.75, tw, uMotion) * (0.55 + 0.45 * fract(seed * 17.0)) * shown;
    size = mix(1.3 + 2.6 * seed, 1.0 + 1.6 * fract(seed * 5.0), f) * uDpr * globeScale * (1.0 + uK3.y * 0.6);
    col = mix(vec3(0.55, 0.38, 1.0), vec3(1.0, 0.45, 0.78), fract(seed * 7.3));
    col = mix(col, vec3(0.62, 0.86, 1.0), step(0.86, fract(seed * 13.1)));
    col = mix(col, mix(vec3(1.0, 0.72, 0.3), vec3(1.0, 0.86, 0.6), fract(seed * 5.7)), uK3.y);
  } else if (kind < 2.5) {
    // Arcs: links between cities; in the last chapter, a network of thought in violet and white that forms as you read.
    vec3 v = uRot * aA;
    px = uGlobe.xy + v.xy * uGlobe.z;
    float head = fract(uTime * 0.10 + w);
    float trail = tt <= head ? exp(-(head - tt) * 8.0) : 0.0;
    float landing = exp(-pow((head - 1.0) / 0.04, 2.0)) * step(0.995, tt);
    trail = mix(0.55, trail, uMotion);
    float formed = step(seed, uK3.z);
    a = uK.w * formed * (1.0 - hidden(v)) * (0.16 + 1.1 * trail + landing * 2.4);
    size = (1.1 + 2.2 * trail + landing * 6.0) * uDpr * globeScale;
    float pick = step(0.5, fract(seed * 3.7 + 0.13));
    col = mix(vec3(1.0, 0.64, 0.24), vec3(0.18, 0.92, 0.84), pick);
    col = mix(col, mix(vec3(0.78, 0.6, 1.0), vec3(0.95, 0.95, 1.0), pick), uK3.w);
  } else if (kind < 3.5) {
    vec3 v = uRot * aA;
    px = uGlobe.xy + v.xy * uGlobe.z;
    float pulse = pow(0.5 + 0.5 * sin((tt * 5.0 - uTime * 0.35 + seed * 3.0) * TAU), 10.0) * uMotion;
    a = uK2.x * (1.0 - hidden(v)) * (0.16 + 0.95 * pulse) * (1.0 - w * 0.3);
    size = (1.1 + 2.0 * pulse) * uDpr * globeScale;
    col = mix(vec3(0.62, 0.45, 1.0), vec3(0.95, 0.9, 1.0), w);
  } else {
    // Voyager's route, drawn once: the stretch already flown is a fine, bright line; the stretch ahead, faint dots.
    px = pathAt(tt);
    float flown = step(tt, uK2.y);
    a = uK2.z * mix(0.3 * seed, 0.55, flown);
    size = 1.3 * uDpr;
    col = mix(vec3(0.6, 0.62, 0.9), vec3(0.82, 0.86, 1.0), flown);
    if (w > 0.5) {
      // The spacecraft: a small, steady point of light on the route, where the flown stretch ends.
      px = pathAt(uK2.y);
      a = uK2.z * 1.5;
      size = 2.2 * uDpr;
      col = vec3(1.0, 0.95, 0.86);
    }
  }

  a *= 1.0 - 0.55 * uDim;
  gl_Position = vec4(px / uRes * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = max(size * 4.0, 1.0);
  vA = a;
  vCol = col;
  vFlare = flare;
}
`;

export const POINTS_FRAG = `
precision mediump float;
varying vec3 vCol;
varying float vA;
varying float vFlare;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r2 = dot(c, c) * 4.0;
  if (r2 > 1.0 || vA < 0.002) discard;
  float k = exp(-r2 * 16.0) + exp(-r2 * 4.0) * 0.12;
  // A glinting star throws a faint cross of light.
  k += vFlare * (exp(-abs(c.x) * 70.0) * exp(-abs(c.y) * 7.0) + exp(-abs(c.y) * 70.0) * exp(-abs(c.x) * 7.0)) * 0.3;
  gl_FragColor = vec4(vCol * k * vA, 0.0);
}
`;
