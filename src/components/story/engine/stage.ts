import { addDust, addStars, DUST_POINTS, earthMap, emptySet, type PointSet } from "@/components/story/engine/geo";
import { apply, clamp, galaxyMatrix, lerp, seeded, transpose, unit, viewMatrix } from "@/components/story/engine/math";
import { HORIZON_TOP, LUNAR, MOON, NARROW_BELOW } from "@/components/story/layout";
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
  /** A chart lies over the scene: the Moon and the line out to it step back, 0 to 1. */
  veil: number;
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
  "uRes", "uTime", "uIntro", "uGlobe", "uInv", "uSunW", "uSunV", "uSunOn", "uDim", "uDots", "uFlare",
  "uNebula", "uMist", "uFlash", "uBeam", "uScroll", "uOcean", "uLand", "uRim", "uNebA", "uNebB", "uEarth", "uEarthReady",
  "uDotN", "uNoise", "uMoon", "uLunar", "uLunarDir",
];
const POINT_UNIFORMS = ["uRes", "uGlobe", "uRot", "uGal", "uTime", "uDpr", "uDim", "uScroll", "uMotion", "uIntro", "uK"];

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

/** Between two sizes, evenly in proportion: a zoom from 300 px to 3 px feels as even as one from 30 px to 3. */
const geo = (a: number, b: number, t: number) => (a > 0 && b > 0 ? a * Math.pow(b / a, t) : lerp(a, b, t));

/**
 * The WebGL stage behind the story: one full-screen pass for the sky, the globe and the things the copy names, then the
 * particles. It owns its context, its buffers and textures, and draws one frame of a scene on request; the director
 * decides when. The canvas renders at 1 pixel per CSS pixel on desktop and 0.75 on phones: the scene is soft light, and
 * a 2× canvas would cost four times the work for no visible gain.
 *
 * The canvas may be taller than the frame the scene is laid out in: on a phone it covers the screen with the browser's
 * bars away, while the globe and everything else keep the places they have with the bars showing. The extra strip at
 * the foot shows more of the same sky.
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
  /** The frame's height in CSS pixels as the director gave it, and in backing pixels. */
  private frameCss = 0;
  private frame = 1;
  private narrow = false;
  private clock = 0;
  private last = 0;
  private spinAngle = 0;
  private disposed = false;
  /** Frames drawn, for tests and the performance check. */
  frames = 0;
  /**
   * True where WebGL has no graphics card to run on and draws in software. The browser then composites the page in
   * software too, and cuts a canvas that something covers at the wrong end: story.css sees to that.
   */
  readonly software: boolean;
  /** Where the line to the Moon starts and where the Moon was last drawn, in CSS pixels, for the page's labels. */
  marks = { start: [0, 0] as [number, number], moon: [0, 0, 0] as [number, number, number] };
  /** Where the globe was last drawn. */
  view: GlobeView = { x: 0, y: 0, r: 0, on: 0, lon: 0, lat: 0, narrow: false };

  private constructor(
    private canvas: HTMLCanvasElement,
    gl: WebGLRenderingContext,
    private phone: boolean,
  ) {
    this.gl = gl;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    this.software = /swiftshader|llvmpipe|softpipe|software/i.test(info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "");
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

  /**
   * Matches the backing store to the canvas's size on screen, at one pixel per CSS pixel or less. `frame` is the height
   * the scene is laid out in, in CSS pixels, measured from the canvas's top; without one it is the canvas's own.
   */
  resize(frame = this.frameCss) {
    const cssW = Math.max(1, this.canvas.clientWidth);
    const cssH = Math.max(1, this.canvas.clientHeight);
    this.narrow = cssW < NARROW_BELOW;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.phone ? 0.75 : 1) * this.quality;
    const w = Math.round(cssW * this.dpr);
    const h = Math.round(cssH * this.dpr);
    this.frameCss = frame;
    this.frame = frame > 0 && frame < cssH ? Math.round(frame * this.dpr) : h;
    if (w !== this.width || h !== this.height) {
      this.width = w;
      this.height = h;
      this.canvas.width = w;
      this.canvas.height = h;
    }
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

  /**
   * The globe's centre and radius in backing pixels, y up, eased between its own place and the horizon. Places are
   * shares of the frame, measured down from the canvas's top, so a canvas taller than the frame moves nothing.
   */
  private placement(s: SceneState): [number, number, number] {
    const W = this.width;
    const H = this.frame;
    const top0 = this.height;
    const [x, y, r] = this.narrow ? s.narrow : s.wide;
    let own: [number, number, number] = [x * W, top0 - y * H, r * Math.min(W, H)];
    // At true scale the Earth is as small as it must be for the Moon, 60 Earth radii away, to fit on screen.
    if (s.lunar > 0.001) {
      const l = this.narrow ? LUNAR.narrow : LUNAR.wide;
      const span = l.span * (this.narrow ? H : W);
      const scale: [number, number, number] = [l.earth[0] * W, top0 - l.earth[1] * H, span / MOON.distance];
      own = [lerp(own[0], scale[0], s.lunar), lerp(own[1], scale[1], s.lunar), geo(own[2], scale[2], s.lunar)];
    }
    if (s.horizon <= 0.001) return own;
    const R = 0.9 * Math.max(W, H);
    const top = (this.narrow ? HORIZON_TOP.narrow : HORIZON_TOP.wide) * H;
    const far: [number, number, number] = [0.5 * W, top0 - (top + R), R];
    const k = s.horizon;
    return [lerp(own[0], far[0], k), lerp(own[1], far[1], k), lerp(own[2], far[2], k)];
  }

  /** A point given as fractions of the frame from the top left, in backing pixels with y up. */
  private at(p: readonly [number, number]): [number, number] {
    return [p[0] * this.width, this.height - p[1] * this.frame];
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
    gl.uniform1f(u.uDots, s.dots);
    gl.uniform3f(u.uFlare, gx + (sunV[0] / sxy) * gr, gy + (sunV[1] / sxy) * gr, s.flare * s.on);
    gl.uniform1f(u.uNebula, s.nebula);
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
    // The Moon at its true distance and size: 60.3 Earth radii away, 27% of the Earth's width, on the side LUNAR gives.
    // The Moon's direction on screen, with y turned up for GL.
    const towards = (this.narrow ? LUNAR.narrow : LUNAR.wide).towards;
    const moonDir: [number, number] = [towards[0], -towards[1]];
    const moonX = gx + moonDir[0] * MOON.distance * gr;
    const moonY = gy + moonDir[1] * MOON.distance * gr;
    const moonR = Math.max(gr * MOON.radius, 1.2 * this.dpr);
    const back = 1 - input.veil;
    gl.uniform4f(u.uMoon, moonX, moonY, moonR, s.moon * s.on * back);
    gl.uniform4f(u.uLunar, s.trace, s.moon * s.lunar * s.on * (1 - 0.6 * s.dim) * back, 0, 0);
    gl.uniform2f(u.uLunarDir, moonDir[0], moonDir[1]);
    const cssY = (yGl: number) => (H - yGl) / css;
    this.marks.start = [(gx + moonDir[0] * gr) / css, cssY(gy + moonDir[1] * gr)];
    this.marks.moon = [moonX / css, cssY(moonY), moonR / css];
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
    gl.uniform3f(p.uK, s.stars, s.dust, s.form);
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
