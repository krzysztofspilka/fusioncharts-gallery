/** Renderers that draw on the processor: Chrome's and Mesa's, and the one Windows uses without a graphics driver. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/**
 * True where WebGL has no graphics chip and draws on the processor, as on many remote desktops. One full-screen shader
 * then takes the whole page with it, to about a frame a second. `failIfMajorPerformanceCaveat` should refuse such a
 * context, but Chromium hands it out all the same, so the renderer's own name decides.
 */
export function drawsInSoftware(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return SOFTWARE.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}

/** The canvas's WebGL 2 context where a graphics chip draws it, or null, so the page keeps its still picture. */
export function chipContext(canvas: HTMLCanvasElement, options: WebGLContextAttributes): WebGL2RenderingContext | null {
  const gl = canvas.getContext("webgl2", { ...options, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (!gl || !drawsInSoftware(gl)) return gl;
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return null;
}
