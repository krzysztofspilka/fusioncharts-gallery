import { addArcs, addDust, addField, addStars, addThread, DUST_POINTS, earthMap, emptySet, type PointSet } from "@/components/story/engine/geo";
import { apply, clamp, galaxyMatrix, lerp, seeded, transpose, unit, viewMatrix } from "@/components/story/engine/math";
import { HORIZON_TOP, NARROW_BELOW, ROUTE_POINTS, voyagerRoute, type Route } from "@/components/story/layout";
import type { SceneState } from "@/components/story/engine/scenes";
import { POINTS_FRAG, POINTS_VERT, QUAD_VERT, SKY_FRAG } from "@/components/story/engine/shaders";

/** What the stage needs each frame besides the scene. */
export interface FrameInput {
  /** 0 at the top of the story, 1 at the end. */
  scroll: number;
  /** A brief bloom when a chapter turns, 0 to 1. */
  flash: number;
  /** The reader's own turn of the globe, in degrees, added to the scene's. */
  userLon: number;
  userTilt: number;
  /** The first second and a half: the stars and glows come up from nothing, 0 to 1. */
  intro: number;
}

/** Where things were drawn, in CSS pixels from the stage's top left, for the labels the page lays over them. */
export interface GlobeView {
  x: number;
  y: number;
  r: number;
  on: number;
  lon: number;
  lat: number;
  narrow: boolean;
}

const FLOATS_M = 4;

type Uniforms = Record<string, WebGLUniformLocation | null>;

interface Program {
  program: WebGLProgram;
  u: Uniforms;
}

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("No shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    throw new Error(gl.getShaderInfoLog(shader) ?? "Shader failed to compile");
  }
  return shader;
}

function link(gl: WebGLRenderingContext, vert: string, frag: string, names: string[]): Program {
  const program = gl.createProgram();
  if (!program) throw new Error("No program");
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vert));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(gl.getProgramInfoLog(program) ?? "Program failed to link");
  }
  return { program, u: Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)])) };
}

const SKY_UNIFORMS = [
  "uRes", "uTime", "uIntro", "uGlobe", "uInv", "uSunW", "uSunV", "uSunOn", "uDim", "uGlass", "uCities", "uDots", "uFlare",
  "uNebula", "uLiquid", "uMist", "uFlash", "uBeam", "uScroll", "uOcean", "uLand", "uRim", "uNebA", "uNebB", "uEarth", "uEarthReady",
  "uDotN", "uNoise", "uMoon", "uJupiter", "uSaturn", "uVeil",
];
const POINT_UNIFORMS = ["uRes", "uGlobe", "uRot", "uGal", "uTime", "uDpr", "uDim", "uScroll", "uMotion", "uIntro", "uK", "uK2", "uK3", "uPath"];

function texture(gl: WebGLRenderingContext, unitIndex: number, filter: number, wrap: number): WebGLTexture | null {
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unitIndex);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return tex;
}

/**
 * The WebGL stage behind the story: one full-screen pass for the sky, the globe and the things the copy names, then the
 * particles. It owns its context, its buffers and textures, and draws one frame of a scene on request; the director
 * decides when. The canvas renders at 1 pixel per CSS pixel on desktop and 0.75 on phones: the scene is soft light, and
 * a 2× canvas would cost four times the work for no visible gain.
 */
export class Stage {
  private gl: WebGLRenderingContext;
  private sky: Program;
  private points: Program;
  private quad: WebGLBuffer | null;
  private bufA: WebGLBuffer | null;
  private bufB: WebGLBuffer | null;
  private bufM: WebGLBuffer | null;
  private count = 0;
  private earth: WebGLTexture | null;
  private noise: WebGLTexture | null;
  private earthReady = 0;
  private motion = true;
  private quality = 1;
  private slow = 0;
  private fast = 0;
  private dpr = 1;
  private width = 1;
  private height = 1;
  private narrow = false;
  private clock = 0;
  private last = 0;
  private spinAngle = 0;
  private disposed = false;
  /** Frames drawn, for tests and the performance check. */
  frames = 0;
  /** Voyager's route in CSS pixels, and in backing pixels with y up for the shader. Both change only on resize. */
  private routeCss: Route = { points: [], at: { jupiter: 0, saturn: 0, helio: 0 } };
  private routeGl = new Float32Array(ROUTE_POINTS * 2);
  /** How much of Voyager's route shows: it appears only once the globe has reached the route's start. */
  routeOn = 0;
  /** Where the globe was last drawn. */
  view: GlobeView = { x: 0, y: 0, r: 0, on: 0, lon: 0, lat: 0, narrow: false };

  private constructor(
    private canvas: HTMLCanvasElement,
    gl: WebGLRenderingContext,
    private phone: boolean,
  ) {
    this.gl = gl;
    this.sky = link(gl, QUAD_VERT, SKY_FRAG, SKY_UNIFORMS);
    this.points = link(gl, POINTS_VERT, POINTS_FRAG, POINT_UNIFORMS);
    this.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.bufA = gl.createBuffer();
    this.bufB = gl.createBuffer();
    this.bufM = gl.createBuffer();
    this.earth = texture(gl, 0, gl.LINEAR, gl.REPEAT);
    this.noise = texture(gl, 1, gl.LINEAR, gl.REPEAT);
    // Value noise for the soft layers: 256 × 256 random values, tiled. One texture fetch replaces four hashes.
    const rand = seeded(5);
    const data = new Uint8Array(256 * 256 * 4);
    for (let i = 0; i < data.length; i += 4) {
      data.fill(Math.floor(rand() * 256), i, i + 3);
      data[i + 3] = 255;
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.noise);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);

    const stars = emptySet();
    addStars(stars, phone ? 320 : 800);
    this.upload(stars);
  }

  /** A stage on `canvas`, or null where WebGL is not available. `onReady` runs once the land has loaded. */
  static create(canvas: HTMLCanvasElement, phone: boolean, onReady: () => void): Stage | null {
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "default", preserveDrawingBuffer: false });
    if (!gl) return null;
    try {
      const stage = new Stage(canvas, gl, phone);
      stage.loadEarth().then(onReady, () => undefined);
      return stage;
    } catch (error) {
      console.warn("The story's WebGL stage could not start.", error);
      return null;
    }
  }

  private async loadEarth() {
    const map = await earthMap(this.phone ? 1024 : 2048);
    if (this.disposed) return;
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.earth);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map.canvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    const set = emptySet();
    addStars(set, this.phone ? 320 : 800);
    addDust(set, DUST_POINTS, map.isLand);
    addArcs(set, this.phone ? 40 : 56);
    addField(set, this.phone ? 8 : 12, this.phone ? 40 : 56);
    addThread(set, this.phone ? 320 : 520);
    this.upload(set);
    this.earthReady = 1;
  }

  private upload(set: PointSet) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufA);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(set.a), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufB);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(set.b), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufM);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(set.m), gl.STATIC_DRAW);
    this.count = set.m.length / FLOATS_M;
  }

  /** Off freezes every animation: the frame still follows the scroll. */
  setMotion(motion: boolean) {
    if (motion === this.motion) return;
    this.motion = motion;
    this.last = 0;
  }

  /** Matches the backing store to the canvas's size on screen, at one pixel per CSS pixel or less. */
  resize() {
    const cssW = Math.max(1, this.canvas.clientWidth);
    const cssH = Math.max(1, this.canvas.clientHeight);
    this.narrow = cssW < NARROW_BELOW;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.phone ? 0.75 : 1) * this.quality;
    const w = Math.round(cssW * this.dpr);
    const h = Math.round(cssH * this.dpr);
    if (w !== this.width || h !== this.height) {
      this.width = w;
      this.height = h;
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.routeCss = voyagerRoute(cssW, cssH);
    this.routeCss.points.forEach(([x, y], i) => {
      this.routeGl[i * 2] = x * this.dpr;
      this.routeGl[i * 2 + 1] = h - y * this.dpr;
    });
  }

  /**
   * Renders fewer pixels after a run of slow frames, and more again after a long run of fast ones. Only back-to-back
   * frames count: when the director waits on purpose between ambient frames, the gap says nothing about drawing.
   */
  private adapt(dt: number) {
    // The first seconds are busy with the page itself, not with drawing.
    if (dt > 0.07 || this.clock < 3) return;
    if (dt > 0.045) {
      this.slow++;
      this.fast = 0;
    } else {
      this.slow = Math.max(0, this.slow - 1);
      this.fast++;
    }
    if (this.slow > 30 && this.quality > 0.75) {
      this.quality = Math.max(0.75, this.quality * 0.85);
      this.slow = 0;
      this.resize();
    } else if (this.fast > 240 && this.quality < 1) {
      this.quality = Math.min(1, this.quality / 0.85);
      this.fast = 0;
      this.resize();
    }
  }

  /** The globe's centre and radius in backing pixels, y up, eased between its own place and the horizon. */
  private placement(s: SceneState): [number, number, number] {
    const W = this.width;
    const H = this.height;
    const [x, y, r] = this.narrow ? s.narrow : s.wide;
    const own: [number, number, number] = [x * W, (1 - y) * H, r * Math.min(W, H)];
    if (s.horizon <= 0.001) return own;
    const R = 0.9 * Math.max(W, H);
    const top = (this.narrow ? HORIZON_TOP.narrow : HORIZON_TOP.wide) * H;
    const far: [number, number, number] = [0.5 * W, H - (top + R), R];
    const k = s.horizon;
    return [lerp(own[0], far[0], k), lerp(own[1], far[1], k), lerp(own[2], far[2], k)];
  }

  /** A point given as fractions of the stage from the top left, in backing pixels with y up. */
  private at(p: readonly [number, number]): [number, number] {
    return [p[0] * this.width, (1 - p[1]) * this.height];
  }

  /** Voyager's route in CSS pixels from the top left, for labels: where it starts and ends, and its waypoints. */
  route() {
    const { points, at } = this.routeCss;
    const along = (f: number) => points[Math.round(f * (points.length - 1))] ?? [0, 0];
    return { earth: points[0] ?? [0, 0], jupiter: along(at.jupiter), saturn: along(at.saturn), helio: along(at.helio), probe: points[points.length - 1] ?? [0, 0], at };
  }

  render(s: SceneState, input: FrameInput) {
    if (this.disposed || this.gl.isContextLost()) return;
    const now = performance.now() / 1000;
    const dt = this.last ? Math.min(0.1, now - this.last) : 0;
    this.last = now;
    if (this.motion) {
      this.clock += dt;
      this.adapt(dt);
      if (s.spin > 0.005) this.spinAngle += s.spin * dt;
      else this.spinAngle = Math.atan2(Math.sin(this.spinAngle), Math.cos(this.spinAngle)) * Math.max(0, 1 - dt * 0.9);
    }

    const gl = this.gl;
    const W = this.width;
    const H = this.height;
    const minRes = Math.min(W, H);
    const [gx, gy, gr] = this.placement(s);
    const lonView = s.lon + (this.spinAngle * 180) / Math.PI + input.userLon;
    const tiltView = clamp(s.tilt + input.userTilt, -85, 85);
    const view = viewMatrix(lonView, tiltView);
    const inv = transpose(view);
    const css = this.dpr || 1;
    this.view = { x: gx / css, y: (H - gy) / css, r: gr / css, on: s.on, lon: ((((lonView + 180) % 360) + 360) % 360) - 180, lat: tiltView, narrow: this.narrow };
    // The Sun stays where it is on screen while the reader turns the globe, as if they were turning the Earth.
    const sunW = unit(s.decl, lonView + s.sunLon);
    const sunV = apply(view, sunW);
    const sxy = Math.hypot(sunV[0], sunV[1]) || 1;
    const dotN = clamp(Math.round((gr / this.dpr) * 0.75 / 24) * 24, 120, 480);
    const time = this.motion ? this.clock : 12;
    // The route belongs to the scene, not to the globe: it starts where Earth sits for the voyage, and shows only once
    // the globe is there, so no line ever runs from a moving Earth.
    const route = this.route();
    const toGl = (p: readonly number[]): [number, number] => [p[0] * this.dpr, H - p[1] * this.dpr];
    const start = toGl(route.earth);
    const arrived = 1 - clamp((Math.hypot(gx - start[0], gy - start[1]) - 2) / (0.03 * minRes));
    this.routeOn = s.planets * arrived * s.on;
    const helio = toGl(route.helio);
    const veilCentre = this.at([-0.25, 1.15]);
    const planetR = minRes * (this.narrow ? 0.03 : 0.026);

    gl.viewport(0, 0, W, H);
    gl.disable(gl.BLEND);
    gl.useProgram(this.sky.program);
    const u = this.sky.u;
    gl.uniform2f(u.uRes, W, H);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uIntro, input.intro);
    gl.uniform4f(u.uGlobe, gx, gy, Math.max(gr, 1), s.on);
    gl.uniformMatrix3fv(u.uInv, false, inv);
    gl.uniform3fv(u.uSunW, sunW);
    gl.uniform3fv(u.uSunV, sunV);
    gl.uniform1f(u.uSunOn, s.sunOn);
    gl.uniform1f(u.uDim, s.dim);
    gl.uniform1f(u.uGlass, s.glass);
    gl.uniform1f(u.uCities, s.cities);
    gl.uniform1f(u.uDots, s.dots);
    gl.uniform3f(u.uFlare, gx + (sunV[0] / sxy) * gr, gy + (sunV[1] / sxy) * gr, s.flare * s.on);
    gl.uniform1f(u.uNebula, s.nebula);
    gl.uniform1f(u.uLiquid, s.liquid);
    gl.uniform1f(u.uMist, s.mist);
    gl.uniform1f(u.uFlash, input.flash);
    gl.uniform1f(u.uBeam, s.beam);
    gl.uniform1f(u.uScroll, input.scroll);
    gl.uniform3fv(u.uOcean, s.ocean);
    gl.uniform3fv(u.uLand, s.land);
    gl.uniform3fv(u.uRim, s.rim);
    gl.uniform3fv(u.uNebA, s.nebA);
    gl.uniform3fv(u.uNebB, s.nebB);
    gl.uniform1f(u.uEarthReady, this.earthReady);
    gl.uniform1f(u.uDotN, dotN);
    gl.uniform4f(u.uMoon, gx + gr * 1.75, gy + gr * 0.55, gr * 0.27, s.moon * s.on);
    // Each planet sits just above the route, so the line passes close by it, as a flyby does, not through it.
    const jupiter = toGl(route.jupiter);
    const saturn = toGl(route.saturn);
    gl.uniform4f(u.uJupiter, jupiter[0], jupiter[1] + planetR * 1.6, planetR, this.routeOn);
    gl.uniform4f(u.uSaturn, saturn[0], saturn[1] + planetR * 1.4, planetR * 0.8, this.routeOn);
    // The heliopause shows as the spacecraft nears it.
    gl.uniform4f(u.uVeil, veilCentre[0], veilCentre[1], Math.hypot(helio[0] - veilCentre[0], helio[1] - veilCentre[1]), s.veil * this.routeOn * clamp((s.path - route.at.helio + 0.08) / 0.1));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.earth);
    gl.uniform1i(u.uEarth, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.noise);
    gl.uniform1i(u.uNoise, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    const aPos = gl.getAttribLocation(this.sky.program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(aPos);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(this.points.program);
    const p = this.points.u;
    gl.uniform2f(p.uRes, W, H);
    gl.uniform4f(p.uGlobe, gx, gy, Math.max(gr, 1), s.on);
    gl.uniformMatrix3fv(p.uRot, false, view);
    gl.uniformMatrix3fv(p.uGal, false, galaxyMatrix(time * 0.025, 1.08, 0.38));
    gl.uniform1f(p.uTime, time);
    gl.uniform1f(p.uDpr, this.dpr * 1.6);
    gl.uniform1f(p.uDim, s.dim);
    gl.uniform1f(p.uScroll, input.scroll);
    gl.uniform1f(p.uMotion, this.motion ? 1 : 0);
    gl.uniform1f(p.uIntro, input.intro);
    gl.uniform4f(p.uK, s.stars, s.dust, s.form, s.arcs * s.on);
    gl.uniform4f(p.uK2, s.field * s.on, s.path, this.routeOn, 0);
    gl.uniform4f(p.uK3, s.share, s.people, s.net, s.netTint);
    gl.uniform2fv(p.uPath, this.routeGl);
    this.drawPoints();
    this.frames++;
  }

  private drawPoints() {
    const gl = this.gl;
    const program = this.points.program;
    const attrs: [string, WebGLBuffer | null, number][] = [
      ["aA", this.bufA, 3],
      ["aB", this.bufB, 3],
      ["aM", this.bufM, 4],
    ];
    const locs = attrs.map(([name, buffer, size]) => {
      const loc = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      return loc;
    });
    gl.drawArrays(gl.POINTS, 0, this.count);
    locs.forEach((loc) => gl.disableVertexAttribArray(loc));
  }

  dispose() {
    this.disposed = true;
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
