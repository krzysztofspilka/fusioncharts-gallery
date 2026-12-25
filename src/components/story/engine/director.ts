import { clamp, smooth } from "@/components/story/engine/math";
import { Rotator } from "@/components/story/engine/rotator";
import { blend, isSceneKey, SCENES, type SceneState } from "@/components/story/engine/scenes";
import { Stage } from "@/components/story/engine/stage";
import { NARROW_BELOW } from "@/components/story/layout";

/** The reader's place in the story, which the page shows in its chapter list and charts. */
export interface Place {
  /** The chapter on screen, by its id. */
  chapter: string;
  /** For every chapter with steps, the index of the step being read, or -1 before the first. */
  steps: Record<string, number>;
  /**
   * For every chapter with a chart, whether its picture is pinned on screen with time left to fade out before it moves
   * on. A chart shows only while this holds, so it is never seen sliding in or out.
   */
  pinned: Record<string, boolean>;
}

/** What the page hands the director besides its elements. */
export interface DirectorOptions {
  /** The draggable handle laid over the globe. */
  handle: HTMLElement | null;
  /**
   * The box the scene is laid out in: one small viewport tall, the screen with the browser's bars showing. A phone's
   * screen grows when its address bar slides away, and the canvas covers that too, but nothing is placed or timed by it,
   * so the bar never moves the story.
   */
  frame: HTMLElement | null;
}

interface Anchor {
  key: keyof typeof SCENES;
  y: number;
}

interface Step {
  chapter: string;
  index: number;
  top: number;
  /** The chapter's chart is up on this screen. */
  chart: boolean;
}

/** A screen's line of words on a narrow screen, where it waits at the foot of the screen. */
interface Line {
  el: HTMLElement;
  /** Where the reader's place is when the line starts to come in, and when it has settled. */
  from: number;
  to: number;
  /** Where the reader's place is at the end of the stretch the line lights over, and the share of it that lights it. */
  lit: number;
  share: number;
  /** The bottom edge of the line's screen. The line has gone by the time this edge reaches the foot of the screen. */
  bottom: number;
  /** What was last written to the page, so the same values are never written twice. */
  shown: string;
}

/** A step is the one being read once its top edge is this far down the screen, as a share of the screen's height. */
const READ = 0.62;
/**
 * A scene holds still for the first and last tenth of the way between two anchors; the move eases across the rest.
 */
const HOLD = 0.1;
/**
 * A line fades where it rests, at the foot of the screen, over this share of a screen's scroll, and has gone as its
 * own screen's bottom edge reaches the foot of the screen. From there that edge would carry it up the page, over the
 * scene's labels and then the chart, so a line is never seen anywhere but at the foot. The next line's screen comes
 * onto the screen at that same moment, so the two hand over with little scroll between them.
 */
const LINE_FADE = 0.16;
/** A line that comes in with a camera move is fully lit this far into the move, so it can be read early. */
const LINE_LIT = 0.2;
/** How far below its place a line starts, in CSS pixels. */
const LINE_RISE = 20;

/** Ambient motion runs at 30 frames a second at most, and at 14 once the reader has been still for six seconds. */
const AMBIENT_MS = 1000 / 30;
const IDLE_MS = 1000 / 14;
const IDLE_AFTER = 6000;
const INTRO_MS = 1300;
/** How long the Moon, its line and the scene's labels take to step back for a chart on a narrow screen, in seconds. */
const VEIL_S = 0.4;

/**
 * Runs the story: it measures where each scene anchor and step sits in the page, turns the scroll into a scene for the
 * stage, and tells the page which chapter and step the reader is on. Frames are drawn at full rate only while something
 * changes, such as the scroll, a drag, the intro or a chapter's bloom; ambient motion is capped at 30 a second and
 * drops to 14 after a few idle seconds, so the page goes quiet. With motion off, a frame is drawn only on change.
 *
 * On narrow screens it also brings each screen's line of words in and out, in the same frame and from the same scroll
 * as the scene, so the words and the globe move as one however fast the reader's thumb goes. With motion off the lines
 * still light and fade with the scroll, which is the reader's own doing, but nothing rises.
 */
export class Director {
  private stage: Stage | null;
  private rotator: Rotator | null = null;
  private anchors: Anchor[] = [];
  private steps: Step[] = [];
  private lines: Line[] = [];
  /** Whether the director leads the lines with the scroll: on narrow screens only. */
  private leading = false;
  /** The wide layout's own media query, as story.css writes it; narrow is everything else. */
  private wide = matchMedia(`(min-width: ${NARROW_BELOW}px)`);
  /** The height everything is placed and timed by: the frame's, which a phone's address bar does not change. */
  private vh = 1;
  /** How far down the foot of the screen is, as the reader sees it now: further than the frame with the bars away. */
  private foot = 1;
  private chapters: { id: string; top: number }[] = [];
  /** Each chapter's pinned stretch: where its picture layer sticks. */
  private scrollies: { id: string; top: number; bottom: number }[] = [];
  private marks = new Map<string, HTMLElement>();
  /** Each label's width, read once, so a label near the edge can be kept on screen without reading layout every frame. */
  private markWidth = new Map<string, number>();
  private storyTop = 0;
  private storyHeight = 1;
  private raf = 0;
  private timer = 0;
  private visible = true;
  private motion = true;
  private dirty = true;
  private lastScroll = -1;
  private lastDraw = 0;
  private lastInput = performance.now();
  private lastTick = 0;
  private introStart = 0;
  private lastChapter = "";
  private flash = 0;
  /** How far the scene's own drawings have stepped back for a chart that lies over them, 0 to 1. */
  private veil = 0;
  private aria = "";
  private place: Place = { chapter: "", steps: {}, pinned: {} };
  private observer: ResizeObserver;
  private intersection: IntersectionObserver;
  private onScroll = () => this.invalidate();
  private onInput = () => {
    this.lastInput = performance.now();
    this.invalidate();
  };
  private onVisibility = () => {
    if (!document.hidden) this.invalidate();
  };
  private onResize = () => {
    this.markWidth.clear();
    this.measure();
    this.stage?.resize(this.vh);
    this.invalidate();
  };

  constructor(
    private root: HTMLElement,
    private canvas: HTMLCanvasElement,
    private report: (place: Place) => void,
    private options: DirectorOptions,
  ) {
    const phone = Math.min(window.innerWidth, window.innerHeight) < 600 || matchMedia("(pointer: coarse)").matches;
    this.stage = Stage.create(canvas, phone, () => this.invalidate());
    root.dataset.stage = this.stage ? "webgl" : "none";
    if (this.stage?.software) root.dataset.gl = "software";
    if (this.stage && options.handle) this.rotator = new Rotator(options.handle, () => this.onInput());
    root.querySelectorAll<HTMLElement>("[data-mark]").forEach((el) => this.marks.set(el.dataset.mark ?? "", el));
    this.measure();
    this.stage?.resize(this.vh);
    this.observer = new ResizeObserver(this.onResize);
    this.observer.observe(root);
    this.intersection = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.invalidate();
    });
    this.intersection.observe(root);
    window.addEventListener("scroll", this.onScroll, { passive: true });
    window.addEventListener("resize", this.onResize);
    for (const type of ["pointermove", "pointerdown", "wheel", "keydown", "touchstart"]) window.addEventListener(type, this.onInput, { passive: true });
    document.addEventListener("visibilitychange", this.onVisibility);
    this.invalidate();
  }

  /** Reads every anchor's and step's place in the document. Layout is read here only, not in the loop. */
  private measure() {
    const scrollY = window.scrollY;
    const rect = this.root.getBoundingClientRect();
    const vh = this.options.frame?.clientHeight || window.innerHeight;
    this.vh = vh;
    this.foot = Math.max(vh, window.innerHeight);
    this.storyTop = rect.top + scrollY;
    this.storyHeight = Math.max(1, rect.height - vh);
    const anchorOf = new Map<HTMLElement, number>();
    this.anchors = [];
    for (const el of this.root.querySelectorAll<HTMLElement>("[data-scene]")) {
      const key = el.dataset.scene ?? "";
      if (!isSceneKey(key)) continue;
      const r = el.getBoundingClientRect();
      anchorOf.set(el, this.anchors.length);
      this.anchors.push({ key, y: r.top + scrollY + r.height / 2 });
    }
    this.lines = [];
    this.steps = [...this.root.querySelectorAll<HTMLElement>("[data-step]")].map((el) => {
      const r = el.getBoundingClientRect();
      const top = r.top + scrollY;
      const say = el.querySelector<HTMLElement>(".story-say");
      if (say) {
        // Where the reader's place is when the line's screen comes onto the reader's screen, the line with it, and
        // when its step becomes the one being read.
        const enters = top - this.foot + 0.5 * vh;
        const read = top - (READ - 0.5) * vh;
        const j = anchorOf.get(el) ?? -1;
        const a = this.anchors[j - 1];
        const b = this.anchors[j];
        const moves = a && b && a.key !== b.key;
        const start = moves ? a.y + HOLD * (b.y - a.y) : enters;
        // A camera move that starts with the line on screen: the line comes in over the move, lighting with its first
        // part and settling as the scene does. Otherwise the line lights as it slides up the screen with its own screen
        // and is fully lit as it reaches its resting place; it has settled once its step is the one being read, or
        // once a move already under way ends.
        const led = moves && start >= enters;
        const from = led ? start : enters;
        const to = Math.max(moves ? b.y - HOLD * (b.y - a.y) : read, from + 1);
        const rest = this.foot - (parseFloat(getComputedStyle(say).bottom) || 0) - say.offsetHeight;
        const lit = led ? to : Math.max(top - rest + 0.5 * vh, from + 1);
        this.lines.push({ el: say, from, to, lit, share: led ? LINE_LIT : 1, bottom: r.bottom + scrollY, shown: "" });
      }
      return { chapter: el.dataset.chapter ?? "", index: Number(el.dataset.step), top, chart: el.dataset.kind === "chart" };
    });
    this.chapters = [...this.root.querySelectorAll<HTMLElement>("[data-chapter-root]")].map((el) => ({
      id: el.id,
      top: el.getBoundingClientRect().top + scrollY,
    }));
    this.scrollies = [...this.root.querySelectorAll<HTMLElement>("[data-chapter-root]")].flatMap((section) => {
      const el = section.querySelector<HTMLElement>(".story-scrolly");
      if (!el) return [];
      const r = el.getBoundingClientRect();
      return [{ id: section.id, top: r.top + scrollY, bottom: r.bottom + scrollY }];
    });
    this.leadLines();
  }

  /**
   * Leads a narrow screen's lines with the scroll, and tells the page's styles so. Wide screens keep their lines in
   * the flow of the page.
   */
  private leadLines() {
    const leading = !this.wide.matches;
    if (leading !== this.leading) {
      this.leading = leading;
      if (leading) this.root.dataset.lines = "scroll";
      else delete this.root.dataset.lines;
      for (const line of this.lines) line.shown = "";
    }
    // Placed at once, so a line is never painted with the values of an earlier place.
    this.placeLines(window.scrollY);
  }

  /**
   * Brings each line in and out with the scroll: it lights and rises a little as the scene moves to its screen, rests,
   * then fades where it rests, before the end of its screen can carry it up the page. Only opacity and transform
   * change, and only on the one or two lines that are on their way. With motion off only the opacity does: nothing
   * rises.
   */
  private placeLines(scrollY: number) {
    if (!this.leading) return;
    const vh = this.vh;
    const probe = scrollY + vh * 0.5;
    const drop = this.motion ? LINE_RISE : 0;
    for (const line of this.lines) {
      const enter = smooth((probe - line.from) / (line.to - line.from));
      const leave = smooth(1 - (line.bottom - scrollY - this.foot) / (LINE_FADE * vh));
      const lit = clamp(smooth((probe - line.from) / (line.lit - line.from)) / line.share) * (1 - leave);
      const shown = `${lit.toFixed(3)} ${((1 - enter) * drop).toFixed(1)}px`;
      if (shown === line.shown) continue;
      line.shown = shown;
      const [opacity, rise] = shown.split(" ");
      line.el.style.setProperty("--story-line", opacity);
      line.el.style.setProperty("--story-rise", rise);
    }
  }

  /** The scene at the reader's place: each anchor holds still near it, and the scene eases between anchors. */
  private sceneAt(probe: number): SceneState {
    const list = this.anchors;
    if (!list.length) return { ...SCENES.open };
    if (probe <= list[0].y) return { ...SCENES[list[0].key] };
    for (let i = 0; i < list.length - 1; i++) {
      const a = list[i];
      const b = list[i + 1];
      if (probe <= b.y) {
        // Each anchor holds still for the first and last tenth of the way; the move eases across the 80% between.
        const t = smooth((clamp((probe - a.y) / Math.max(1, b.y - a.y)) - HOLD) / (1 - 2 * HOLD));
        return blend(SCENES[a.key], SCENES[b.key], t);
      }
    }
    return { ...SCENES[list[list.length - 1].key] };
  }

  private locate(scrollY: number, vh: number): Place {
    const line = scrollY + vh * READ;
    const steps: Record<string, number> = {};
    for (const step of this.steps) {
      if (!(step.chapter in steps)) steps[step.chapter] = -1;
      if (step.top <= line) steps[step.chapter] = Math.max(steps[step.chapter], step.index);
    }
    let chapter = this.chapters[0]?.id ?? "";
    for (const c of this.chapters) if (c.top <= scrollY + vh * 0.5) chapter = c.id;
    const pinned: Record<string, boolean> = {};
    for (const s of this.scrollies) pinned[s.id] = scrollY >= s.top - 2 && scrollY + vh <= s.bottom - vh * 0.3;
    return { chapter, steps, pinned };
  }

  private changed(next: Place): boolean {
    const prev = this.place;
    if (prev.chapter !== next.chapter) return true;
    if (Object.keys(next.pinned).some((k) => prev.pinned[k] !== next.pinned[k])) return true;
    return Object.keys(next.steps).some((k) => prev.steps[k] !== next.steps[k]);
  }

  private frame = () => {
    this.raf = 0;
    const now = performance.now();
    const scrollY = window.scrollY;
    const vh = this.vh;
    const scrolled = scrollY !== this.lastScroll;
    this.lastScroll = scrollY;
    const place = this.locate(scrollY, vh);
    if (this.changed(place)) {
      this.place = place;
      this.report(place);
    }
    if (scrolled) this.placeLines(scrollY);
    if (place.chapter !== this.lastChapter) {
      if (this.lastChapter && this.motion && this.stage) this.flash = 1;
      this.lastChapter = place.chapter;
      this.rotator?.release();
    }
    const dt = this.lastTick ? Math.min(0.1, (now - this.lastTick) / 1000) : 0;
    this.lastTick = now;
    const turning = this.rotator?.step(dt) ?? false;
    // On a narrow screen a chart lies over the whole scene, so the Moon, its line and the scene's labels step back as
    // soon as a chart's step is the one being read, without waiting for the camera's move to dim them: over a moment,
    // or at once with motion off.
    const charted = this.stage && this.leading && this.steps.some((step) => step.chart && step.chapter === place.chapter && step.index === place.steps[step.chapter]);
    const veiling = this.veil !== (charted ? 1 : 0);
    if (veiling) this.veil = this.motion ? clamp(this.veil + (charted ? 1 : -1) * (dt / VEIL_S)) : charted ? 1 : 0;
    if (!this.introStart) this.introStart = now;
    const intro = this.motion ? smooth((now - this.introStart) / INTRO_MS) : 1;
    const busy = this.dirty || scrolled || turning || this.flash > 0 || intro < 1 || veiling;
    const idle = now - this.lastInput > IDLE_AFTER;
    const gap = idle ? IDLE_MS : AMBIENT_MS;
    const due = busy || (this.motion && now - this.lastDraw >= gap - 2);

    if (due && this.stage && this.visible) {
      const scene = this.sceneAt(scrollY + vh * 0.5);
      this.stage.render(scene, {
        scroll: clamp((scrollY - this.storyTop) / this.storyHeight),
        flash: this.flash,
        userLon: this.rotator?.lon ?? 0,
        userTilt: this.rotator?.tilt ?? 0,
        intro,
        veil: this.veil,
      });
      this.placeHandle();
      this.placeMarks(scene);
      this.lastDraw = now;
      if (this.root.dataset.live !== "true") this.root.dataset.live = "true";
      this.flash = Math.max(0, this.flash - 0.035);
      this.dirty = false;
    }
    // Without WebGL there is nothing to draw: the reader's place and the lines are all a frame is for.
    if (!this.stage) this.dirty = false;

    if (!this.visible || document.hidden) return;
    if (busy) this.raf = requestAnimationFrame(this.frame);
    else if (this.motion && this.stage) {
      const wait = Math.max(0, gap - (performance.now() - this.lastDraw));
      this.timer = window.setTimeout(() => {
        this.timer = 0;
        if (!this.raf) this.raf = requestAnimationFrame(this.frame);
      }, wait);
    }
  };

  /** Lays the focusable, draggable handle over the globe, and keeps its accessible value in step. */
  private placeHandle() {
    const el = this.options.handle;
    const view = this.stage?.view;
    if (!el || !view) return;
    // Where the globe is drawn, for the slow-scroll checks that the camera never jumps.
    el.dataset.view = `${view.x.toFixed(1)},${view.y.toFixed(1)},${view.r.toFixed(2)}`;
    const usable = view.on > 0.5 && view.r > 24;
    el.style.visibility = usable ? "visible" : "hidden";
    if (!usable) return;
    const r = view.r;
    el.style.transform = `translate(${view.x - r}px, ${view.y - r}px)`;
    el.style.width = el.style.height = `${2 * r}px`;
    this.rotator?.setRadius(view.r);
    const lon = Math.round(view.lon);
    const lat = Math.round(view.lat);
    const text = `Centered on ${Math.abs(lat)}° ${lat >= 0 ? "north" : "south"}, ${Math.abs(lon)}° ${lon >= 0 ? "east" : "west"}`;
    if (text !== this.aria) {
      this.aria = text;
      el.setAttribute("aria-valuenow", String(lon));
      el.setAttribute("aria-valuetext", text);
    }
  }

  /** Lays the scene's labels over the things they name, and fades them with the scene. */
  private placeMarks(s: SceneState) {
    const stage = this.stage;
    if (!stage || !this.marks.size) return;
    const v = stage.view;
    const edge = this.canvas.clientWidth;
    const put = (key: string, x: number, y: number, opacity: number, centre = false) => {
      const el = this.marks.get(key);
      if (!el) return;
      el.style.opacity = opacity > 0.02 ? String(Math.min(1, opacity)) : "0";
      if (opacity <= 0.02) return;
      let width = this.markWidth.get(key);
      if (width === undefined) {
        width = el.offsetWidth;
        this.markWidth.set(key, width);
      }
      const left = centre ? x - width / 2 : x;
      el.style.transform = `translate(${clamp(left, 8, Math.max(8, edge - width - 8))}px, ${y}px)`;
    };
    // Labels on the scene give way to a chart: they fade as the scene dims behind it, and step back with the Moon and
    // its line where a chart lies over them.
    const clear = (1 - this.veil) * clamp(1 - Math.max(0, s.dim - 0.2) * 4);
    const m = stage.marks;
    const lunar = s.lunar * s.moon * clear * v.on;
    put("moon", m.moon[0], m.moon[1] - m.moon[2] - 30, lunar, true);
    const mid: [number, number] = [(m.start[0] + m.moon[0]) / 2, (m.start[1] + m.moon[1]) / 2];
    put("distance", v.narrow ? mid[0] + 14 : mid[0], v.narrow ? mid[1] : mid[1] - 34, clamp((s.trace - 0.85) * 7) * lunar, !v.narrow);
    const earthOn = lunar;
    put("earth", v.narrow ? v.x + v.r + 10 : v.x, v.narrow ? v.y - 8 : v.y + v.r + 14, earthOn * v.on, !v.narrow);
    // The Pale Blue Dot's label, beside the dot.
    put("dot", v.x - 10, v.y + 12, v.r < 12 ? s.beam * v.on : 0, true);
  }

  /** Asks for a frame now. */
  private invalidate() {
    this.dirty = true;
    if (this.timer) {
      window.clearTimeout(this.timer);
      this.timer = 0;
    }
    if (!this.raf) this.raf = requestAnimationFrame(this.frame);
  }

  setMotion(motion: boolean) {
    this.motion = motion;
    this.stage?.setMotion(motion);
    this.rotator?.setMotion(motion);
    this.leadLines();
    this.invalidate();
  }

  /** Measures again, after something changed the page's height, such as a chart that loaded. */
  remeasure() {
    this.measure();
    this.invalidate();
  }

  /** Frames the stage has drawn. */
  get frames(): number {
    return this.stage?.frames ?? 0;
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.timer);
    this.observer.disconnect();
    this.intersection.disconnect();
    window.removeEventListener("scroll", this.onScroll);
    window.removeEventListener("resize", this.onResize);
    for (const type of ["pointermove", "pointerdown", "wheel", "keydown", "touchstart"]) window.removeEventListener(type, this.onInput);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.rotator?.dispose();
    this.stage?.dispose();
    this.stage = null;
    delete this.root.dataset.lines;
    delete this.root.dataset.gl;
  }
}
