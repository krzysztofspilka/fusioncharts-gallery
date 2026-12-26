import { SHAPES, STRIPS, STRIPS_FRAGMENT, STRIPS_VERTEX, type Shape } from "@/components/website/strips.shaders";
import { BROAD, LONG, water } from "@/components/website/water";

/**
 * Draws the nine strips on a canvas. A page says which two shapes to show and how far along the change is, and where
 * the shape stands. It draws only while the canvas is on screen and the tab is in front. Without WebGL the still
 * picture behind the canvas shows instead.
 */

/** Points along and across a strip. */
const ALONG = 150;
const ACROSS = 26;
/** Frames slower than this, in milliseconds, lower the resolution, down to `MIN_QUALITY` of the screen's own. */
const SLOW_FRAME = 26;
const MIN_QUALITY = 0.45;
/** At the lowest resolution, frames slower than this hand over to the still pictures. */
const TOO_SLOW = 60;
/** How closely the hand in the water follows the pointer. Low is lazy. */
const HAND = 2.6;
/** The moment a still frame shows, also the one in the still pictures. */
const STILL_AT = 6;

export interface View {
  from: Shape;
  to: Shape;
  /** 0 shows `from`, 1 shows `to`. */
  mix: number;
  /** The middle of the shape, from -1 to 1 across the canvas and up it. */
  x: number;
  y: number;
  scale: number;
  fade: number;
  /** From 0 to 1: how much of the left half, where the words are, is kept clear. */
  veil: number;
  /** From 0 to 1: how much the strips' ends dissolve, for the shapes as wide as the screen. */
  ends: number;
}

export interface Strips {
  look(view: View): void;
  setMotion(on: boolean): void;
}

/** The ribbon's middle line and half its width at `x`, as the shader draws them. */
function ribbonAt(x: number, clock: number): { middle: number; wide: number } {
  const t = clock * 0.1;
  const near = Math.min(1, Math.max(0, (Math.abs(x) - 1.2) / 2.4));
  const aside = near * near * (3 - 2 * near);
  return { middle: 0.36 * Math.sin(x * 0.95 + t) + 0.13 * Math.sin(x * 1.9 - t * 0.8) + 0.3 * aside, wide: 0.7 + 0.16 * Math.sin(x * 1.15 - t * 0.7) + 0.62 * aside };
}

function program(gl: WebGL2RenderingContext): WebGLProgram | null {
  const made = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, STRIPS_VERTEX], [gl.FRAGMENT_SHADER, STRIPS_FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  return gl.getProgramParameter(made, gl.LINK_STATUS) ? made : null;
}

/** The grid every strip shares: its points, and the triangles between them. */
function grid(gl: WebGL2RenderingContext, made: WebGLProgram): number {
  const points: number[] = [];
  const triangles: number[] = [];
  for (let s = 0; s <= ALONG; s++) for (let v = 0; v <= ACROSS; v++) points.push(s / ALONG, (v / ACROSS) * 2 - 1);
  for (let s = 0; s < ALONG; s++) {
    for (let v = 0; v < ACROSS; v++) {
      const a = s * (ACROSS + 1) + v;
      const b = a + ACROSS + 1;
      triangles.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(made, "aAt");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  return triangles.length;
}

/** Returns null where the strips can't be drawn, or only without a graphics chip. `onStill` runs if they have to stop later. */
export function startStrips(canvas: HTMLCanvasElement, first: View, landUrl: string, moving: boolean, onStill: () => void): Strips | null {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, depth: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const made = program(gl);
  if (!made) return null;
  gl.useProgram(made);
  const count = grid(gl, made);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthFunc(gl.LEQUAL);
  const uniform = (name: string) => gl.getUniformLocation(made, name);
  const u = { time: uniform("uTime"), mix: uniform("uMix"), aspect: uniform("uAspect"), from: uniform("uFrom"), to: uniform("uTo"), place: uniform("uPlace"), tilt: uniform("uTilt"), fade: uniform("uFade"), veil: uniform("uVeil"), ends: uniform("uEnds"), size: uniform("uSize"), light: uniform("uLight"), water: uniform("uWater"), behind: uniform("uBehind") };

  let view = first;
  let motion = moving;
  let visible = false;
  let lost = false;
  let request = 0;
  let last = 0;
  let clock = STILL_AT;
  let quality = 1;
  let slow = 0;
  const tilt = { x: 0, y: 0, toX: 0, toY: 0 };
  const light = { x: 0, y: 0, toX: 0, toY: 0, led: false };

  /** The light's own slow path, over the shape, until there is a pointer to follow. */
  const wander = () => {
    light.toX = (canvas.width / canvas.height) * view.x + 0.55 * Math.sin(clock * 0.23 + 0.6);
    light.toY = view.y + 0.4 * Math.cos(clock * 0.31);
  };

  const strips = () => gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0, STRIPS);
  /** Glass shows what is behind it: first every layer is drawn faintly, then the nearest one lies on top. */
  const glass = () => {
    gl.uniform1i(u.behind, 1);
    gl.disable(gl.DEPTH_TEST);
    strips();
    gl.enable(gl.DEPTH_TEST);
    gl.colorMask(false, false, false, false);
    strips();
    gl.colorMask(true, true, true, true);
    gl.uniform1i(u.behind, 0);
    strips();
  };

  const draw = () => {
    if (lost) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (view.fade > 0.003) {
      gl.uniform1f(u.time, clock);
      gl.uniform1f(u.mix, view.mix);
      gl.uniform1f(u.aspect, canvas.width / canvas.height);
      gl.uniform1i(u.from, SHAPES.indexOf(view.from));
      gl.uniform1i(u.to, SHAPES.indexOf(view.to));
      gl.uniform3f(u.place, view.x, view.y, view.scale);
      gl.uniform2f(u.tilt, tilt.x, tilt.y);
      gl.uniform1f(u.fade, view.fade);
      gl.uniform1f(u.veil, view.veil);
      gl.uniform1f(u.ends, view.ends);
      gl.uniform2f(u.size, canvas.width, canvas.height);
      gl.uniform2f(u.light, light.x, light.y);
      glass();
    }
    canvas.dataset.drawn = "";
  };

  const sheet = water();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(u.water, 1);
  const wet = () => {
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, LONG, BROAD, 0, gl.RED, gl.FLOAT, sheet.heights);
  };
  wet();

  /** Where on the ribbon a point of the screen is, from -1 to 1 both ways, or null when it is well clear of it. */
  const onRibbon = (x: number, y: number) => {
    if (view.from !== "ribbon" || view.mix > 0.4 || view.fade < 0.2) return null;
    const unit = 5.2 / (view.scale * 2.9);
    const along = (x - view.x) * (canvas.width / canvas.height) * unit;
    const { middle, wide } = ribbonAt(along, clock);
    const w = ((y - view.y) * unit - middle) / wide;
    const s = (along / 4.6 + 1) / 2;
    const near = Math.exp(-(Math.max(0, Math.abs(w) - 1) ** 2) * 5);
    return s < 0 || s > 1 || near < 0.02 ? null : { s, w: Math.min(1, Math.max(-1, w)), near };
  };
  /** The hand in the water, from -1 to 1 both ways, and where it was one frame ago. It drifts after the pointer, at `toX` and `toY`. */
  const hand = { x: 0, y: 0, toX: 0, toY: 0, wasX: 0, wasY: 0, here: false };
  /** The hand drags the surface with it. A fast one makes a bow wave. */
  const stir = (seconds: number) => {
    const follow = 1 - Math.exp(-seconds * HAND);
    hand.x += (hand.toX - hand.x) * follow;
    hand.y += (hand.toY - hand.y) * follow;
    const wide = canvas.width / canvas.height;
    const dx = (hand.x - hand.wasX) * wide;
    const dy = hand.y - hand.wasY;
    const far = Math.hypot(dx, dy);
    if (hand.here && far > 0.0008) {
      const steps = Math.min(6, Math.ceil(far / 0.05));
      const speed = Math.min(far / Math.max(seconds, 0.008), 2.2);
      for (let k = 1; k <= steps; k++) {
        const at = onRibbon(hand.wasX + ((hand.x - hand.wasX) * k) / steps, hand.wasY + (dy * k) / steps);
        if (at) sheet.push(at.s, at.w, (at.near * (0.13 * speed * (dy / far) - 0.08 * speed * Math.abs(dx / far))) / steps, 0.42);
      }
    }
    hand.wasX = hand.x;
    hand.wasY = hand.y;
  };
  /** Lets a drop fall on the ribbon at a place on the screen, in pixels. */
  const drop = (x: number, y: number, force: number) => {
    const box = canvas.getBoundingClientRect();
    const at = onRibbon(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2);
    if (at && motion) sheet.push(at.s, at.w, force * at.near, 0.34);
  };

  const land = new Image();
  land.onload = () => {
    if (lost) return;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, land);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    draw();
  };
  land.src = landUrl;

  const fit = () => {
    const scale = Math.min(window.devicePixelRatio || 1, 2) * quality;
    const width = Math.max(1, Math.round(canvas.clientWidth * scale));
    const height = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (width === canvas.width && height === canvas.height) return;
    canvas.width = width;
    canvas.height = height;
    draw();
  };

  /** The still pictures take over. The context is not asked back: the page reads the same without it. */
  const stop = () => {
    if (lost) return;
    lost = true;
    delete canvas.dataset.drawn;
    run();
    onStill();
  };
  /** Gives up sharpness before smoothness, after a run of slow frames. The slower they are, the shorter the run. */
  const pace = (gap: number) => {
    slow = gap > SLOW_FRAME ? slow + Math.min(3, gap / SLOW_FRAME) : Math.max(0, slow - 0.5);
    if (slow < 12) return;
    slow = 0;
    if (quality <= MIN_QUALITY) {
      if (gap > TOO_SLOW) stop();
      return;
    }
    quality = Math.max(MIN_QUALITY, quality * 0.75);
    fit();
  };

  const tick = (now: number) => {
    request = 0;
    const gap = last ? now - last : 16;
    last = now;
    pace(gap);
    const seconds = Math.min(gap, 50) / 1000;
    clock += seconds;
    stir(seconds);
    if (sheet.flow(seconds)) wet();
    tilt.x += (tilt.toX - tilt.x) * 0.022;
    tilt.y += (tilt.toY - tilt.y) * 0.022;
    if (!light.led) wander();
    light.x += (light.toX - light.x) * 0.025;
    light.y += (light.toY - light.y) * 0.025;
    draw();
    run();
  };
  const run = () => {
    const on = motion && visible && !lost && !document.hidden && view.fade > 0.003;
    if (on && !request) request = requestAnimationFrame(tick);
    if (!on) {
      cancelAnimationFrame(request);
      request = 0;
      last = 0;
    }
  };

  new ResizeObserver(fit).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  }).observe(canvas);
  document.addEventListener("visibilitychange", run);
  // A finger that scrolls the page must not stir the ribbon, so only a tap counts, once it is known to be one.
  const reach = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const box = canvas.getBoundingClientRect();
    hand.toX = ((e.clientX - box.left) / box.width) * 2 - 1;
    hand.toY = 1 - ((e.clientY - box.top) / box.height) * 2;
    // The first place the pointer shows up is not a movement.
    if (!hand.here) [hand.x, hand.y, hand.wasX, hand.wasY] = [hand.toX, hand.toY, hand.toX, hand.toY];
    hand.here = true;
  };
  const leave = () => (hand.here = false);
  window.addEventListener("pointermove", reach, { passive: true });
  window.addEventListener("pointerdown", (e) => e.pointerType !== "touch" && drop(e.clientX, e.clientY, -0.95), { passive: true });
  window.addEventListener("pointerup", (e) => e.pointerType === "touch" && drop(e.clientX, e.clientY, -0.95));
  document.documentElement.addEventListener("pointerleave", leave);
  if (window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener(
      "pointermove",
      (e) => {
        tilt.toX = (e.clientX / window.innerWidth) * 2 - 1;
        tilt.toY = (e.clientY / window.innerHeight) * 2 - 1;
        light.led = true;
        light.toX = (tilt.toX * window.innerWidth) / window.innerHeight;
        light.toY = -tilt.toY;
      },
      { passive: true },
    );
  }
  canvas.addEventListener("webglcontextlost", stop);

  document.documentElement.addEventListener("pointerleave", () => (light.led = false));

  wander();
  light.x = light.toX;
  light.y = light.toY;
  fit();
  return {
    look(next) {
      view = next;
      // A still page still follows the scroll, one frame at a time.
      if (!request) draw();
      run();
    },
    setMotion(on) {
      motion = on;
      run();
    },
  };
}
