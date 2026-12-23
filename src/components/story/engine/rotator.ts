import { clamp } from "@/components/story/engine/math";

/**
 * The reader's own turn of the globe, on top of the turn the story gives it. Drag it with a mouse or a pen, swipe it
 * sideways on a touch screen (an up or down swipe still scrolls the page), or focus it and use the arrow keys. A
 * flick keeps it turning for a moment, unless motion is off. When the chapter changes, the globe eases back to the
 * story's own view.
 */
export class Rotator {
  /** Degrees of longitude and latitude added to the story's view. */
  lon = 0;
  tilt = 0;
  private vLon = 0;
  private vTilt = 0;
  private drag: { id: number; x: number; y: number; t: number; touch: boolean } | null = null;
  private returning = false;
  private motion = true;
  private radius = 200;

  constructor(
    private el: HTMLElement,
    private changed: () => void,
  ) {
    el.addEventListener("pointerdown", this.down);
    el.addEventListener("pointermove", this.move);
    el.addEventListener("pointerup", this.up);
    el.addEventListener("pointercancel", this.up);
    el.addEventListener("keydown", this.key);
  }

  setMotion(motion: boolean) {
    this.motion = motion;
    if (!motion) {
      this.vLon = 0;
      this.vTilt = 0;
    }
  }

  /** The globe's radius on screen, in CSS pixels, so a drag turns it by about as far as the finger moves. */
  setRadius(r: number) {
    this.radius = Math.max(40, r);
  }

  get dragging(): boolean {
    return this.drag !== null;
  }

  /** Turns back to the story's view: eased while motion is on, at once while it is off. */
  release() {
    if (!this.lon && !this.tilt) return;
    if (this.motion) this.returning = true;
    else {
      this.lon = 0;
      this.tilt = 0;
      this.changed();
    }
  }

  /** Advances inertia and the return; true while anything is still moving. */
  step(dt: number): boolean {
    if (this.drag) return true;
    let moving = false;
    if (this.motion && (Math.abs(this.vLon) > 0.5 || Math.abs(this.vTilt) > 0.5)) {
      this.lon += this.vLon * dt;
      this.tilt = clamp(this.tilt + this.vTilt * dt, -60, 60);
      const decay = Math.exp(-dt * 2.6);
      this.vLon *= decay;
      this.vTilt *= decay;
      moving = true;
    }
    if (this.returning) {
      const k = 1 - Math.exp(-dt * 2.2);
      const wrapped = ((((this.lon + 180) % 360) + 360) % 360) - 180;
      this.lon = wrapped - wrapped * k;
      this.tilt -= this.tilt * k;
      if (Math.abs(this.lon) < 0.05 && Math.abs(this.tilt) < 0.05) {
        this.lon = 0;
        this.tilt = 0;
        this.returning = false;
      }
      moving = true;
    }
    return moving;
  }

  private down = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), touch: e.pointerType === "touch" };
    this.returning = false;
    this.vLon = 0;
    this.vTilt = 0;
    this.el.setPointerCapture(e.pointerId);
    this.el.dataset.dragging = "true";
    this.changed();
  };

  private move = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    const now = performance.now();
    const dx = e.clientX - d.x;
    const dy = d.touch ? 0 : e.clientY - d.y;
    const perPixel = 57.3 / this.radius;
    this.lon -= dx * perPixel;
    this.tilt = clamp(this.tilt + dy * perPixel, -60, 60);
    const dt = Math.max(1, now - d.t) / 1000;
    this.vLon = (-dx * perPixel) / dt;
    this.vTilt = (dy * perPixel) / dt;
    d.x = e.clientX;
    d.y = e.clientY;
    d.t = now;
    this.changed();
  };

  private up = (e: PointerEvent) => {
    if (!this.drag || this.drag.id !== e.pointerId) return;
    // A pause before letting go means no flick.
    if (performance.now() - this.drag.t > 80) {
      this.vLon = 0;
      this.vTilt = 0;
    }
    this.vLon = clamp(this.vLon, -400, 400);
    this.vTilt = clamp(this.vTilt, -200, 200);
    this.drag = null;
    delete this.el.dataset.dragging;
    this.changed();
  };

  private key = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 30 : 10;
    if (e.key === "ArrowLeft") this.lon -= step;
    else if (e.key === "ArrowRight") this.lon += step;
    else if (e.key === "ArrowUp") this.tilt = clamp(this.tilt + step, -60, 60);
    else if (e.key === "ArrowDown") this.tilt = clamp(this.tilt - step, -60, 60);
    else if (e.key === "Home") {
      this.lon = 0;
      this.tilt = 0;
    } else return;
    e.preventDefault();
    this.returning = false;
    this.vLon = 0;
    this.vTilt = 0;
    this.changed();
  };

  dispose() {
    this.el.removeEventListener("pointerdown", this.down);
    this.el.removeEventListener("pointermove", this.move);
    this.el.removeEventListener("pointerup", this.up);
    this.el.removeEventListener("pointercancel", this.up);
    this.el.removeEventListener("keydown", this.key);
  }
}
