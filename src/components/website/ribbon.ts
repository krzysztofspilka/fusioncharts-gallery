import { RIBBON, VERTEX } from "@/components/website/ribbon.shaders";

/**
 * Runs the closing's silk ribbon. It draws only while the canvas is on screen and the tab is in front, and gives up
 * resolution before smoothness on a slow device. Without WebGL the canvas stays empty and the still picture behind it
 * shows instead.
 */

/** The moment a still frame shows, also the one in the still picture. */
const STILL_AT = 7;
/** Pixels drawn for each CSS pixel. More than one smooths the edges, and a sharper screen shows little more. */
const FINENESS = 1.5;
/** Frames slower than this, in milliseconds, lower the resolution. */
const SLOW_FRAME = 26;
const MIN_QUALITY = 0.4;

function compile(gl: WebGL2RenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, RIBBON]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/** Starts the ribbon and returns the switch for its motion, or null where it can't be drawn. */
export function startRibbon(canvas: HTMLCanvasElement, moving: boolean): ((on: boolean) => void) | null {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  const program = gl && compile(gl);
  if (!gl || !program) return null;
  gl.useProgram(program);
  const size = gl.getUniformLocation(program, "uSize");
  const time = gl.getUniformLocation(program, "uTime");

  let motion = moving;
  let visible = false;
  let lost = false;
  let quality = 1;
  let request = 0;
  let last = 0;
  let clock = STILL_AT;
  let slow = 0;

  const draw = () => {
    if (lost) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform1f(time, clock);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.dataset.drawn = "";
  };
  const fit = () => {
    const scale = FINENESS * quality;
    const width = Math.max(1, Math.round(canvas.clientWidth * scale));
    const height = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (width === canvas.width && height === canvas.height) return;
    canvas.width = width;
    canvas.height = height;
    draw();
  };
  /** Lowers the resolution after a run of slow frames, and stops the motion when the lowest is still too slow. */
  const pace = (gap: number) => {
    slow = gap > SLOW_FRAME ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow < 12) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      quality = Math.max(MIN_QUALITY, quality * 0.75);
      fit();
    } else if (gap > SLOW_FRAME * 3) {
      motion = false;
    }
  };
  const tick = (now: number) => {
    request = 0;
    const gap = last ? now - last : 16;
    last = now;
    pace(gap);
    clock += Math.min(gap, 50) / 1000;
    draw();
    run();
  };
  const run = () => {
    const on = motion && visible && !lost && !document.hidden;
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
  canvas.addEventListener("webglcontextlost", () => {
    // The still picture takes over. The context is not asked back: the page reads the same without it.
    lost = true;
    delete canvas.dataset.drawn;
    run();
  });
  fit();
  return (on) => {
    motion = on;
    run();
  };
}
