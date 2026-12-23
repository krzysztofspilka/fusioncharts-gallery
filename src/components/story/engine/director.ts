import { clamp, smooth } from "@/components/story/engine/math";
import { Rotator } from "@/components/story/engine/rotator";
import { blend, isSceneKey, SCENES, type SceneState } from "@/components/story/engine/scenes";
import { Stage } from "@/components/story/engine/stage";
import { countAt } from "@/components/story/engine/geo";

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
  /** World population by year, for the year the points of light stand for. */
  population: readonly (readonly [number, number])[];
}

interface Anchor {
  key: keyof typeof SCENES;
  y: number;
}

interface Step {
  chapter: string;
  index: number;
  top: number;
}

/** Ambient motion runs at 30 frames a second at most, and at 14 once the reader has been still for six seconds. */
const AMBIENT_MS = 1000 / 30;
const IDLE_MS = 1000 / 14;
const IDLE_AFTER = 6000;
const INTRO_MS = 1300;

/**
 * Runs the story: it measures where each scene anchor and step sits in the page, turns the scroll into a scene for the
 * stage, and tells the page which chapter and step the reader is on. Frames are drawn at full rate only while something
 * changes, such as the scroll, a drag, the intro or a chapter's bloom; ambient motion is capped at 30 a second and
 * drops to 14 after a few idle seconds, so the page goes quiet. With motion off, a frame is drawn only on change.
 */
export class Director {
  private stage: Stage | null;
  private rotator: Rotator | null = null;
  private anchors: Anchor[] = [];
  private steps: Step[] = [];
  private chapters: { id: string; top: number }[] = [];
  /** Each chapter's pinned stretch: where its picture layer sticks, and a layer that draws with the scroll, if any. */
  private scrollies: { id: string; top: number; bottom: number; draw: HTMLElement | null }[] = [];
  /** The big number that counts the points of light. */
  private count: HTMLElement | null = null;
  private countText = "";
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
  private aria = "";
  private yearText = "";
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
    this.stage?.resize();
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
    if (this.stage && options.handle) this.rotator = new Rotator(options.handle, () => this.onInput());
    root.querySelectorAll<HTMLElement>("[data-mark]").forEach((el) => this.marks.set(el.dataset.mark ?? "", el));
    this.stage?.resize();
    this.measure();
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
    this.storyTop = rect.top + scrollY;
    this.storyHeight = Math.max(1, rect.height - window.innerHeight);
    this.anchors = [...this.root.querySelectorAll<HTMLElement>("[data-scene]")].flatMap((el) => {
      const key = el.dataset.scene ?? "";
      if (!isSceneKey(key)) return [];
      const r = el.getBoundingClientRect();
      return [{ key, y: r.top + scrollY + r.height / 2 }];
    });
    this.steps = [...this.root.querySelectorAll<HTMLElement>("[data-step]")].map((el) => ({
      chapter: el.dataset.chapter ?? "",
      index: Number(el.dataset.step),
      top: el.getBoundingClientRect().top + scrollY,
    }));
    this.chapters = [...this.root.querySelectorAll<HTMLElement>("[data-chapter-root]")].map((el) => ({
      id: el.id,
      top: el.getBoundingClientRect().top + scrollY,
    }));
    this.scrollies = [...this.root.querySelectorAll<HTMLElement>("[data-chapter-root]")].flatMap((section) => {
      const el = section.querySelector<HTMLElement>(".story-scrolly");
      if (!el) return [];
      const r = el.getBoundingClientRect();
      return [{ id: section.id, top: r.top + scrollY, bottom: r.bottom + scrollY, draw: el.querySelector<HTMLElement>("[data-draw]") }];
    });
    this.count = this.root.querySelector<HTMLElement>("[data-count]");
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
        const t = smooth((clamp((probe - a.y) / Math.max(1, b.y - a.y)) - 0.2) / 0.6);
        return blend(SCENES[a.key], SCENES[b.key], t);
      }
    }
    return { ...SCENES[list[list.length - 1].key] };
  }

  private locate(scrollY: number, vh: number): Place {
    const line = scrollY + vh * 0.62;
    const steps: Record<string, number> = {};
    for (const step of this.steps) {
      if (!(step.chapter in steps)) steps[step.chapter] = -1;
      if (step.top <= line) steps[step.chapter] = Math.max(steps[step.chapter], step.index);
    }
    let chapter = this.chapters[0]?.id ?? "";
    for (const c of this.chapters) if (c.top <= scrollY + vh * 0.5) chapter = c.id;
    const pinned: Record<string, boolean> = {};
    for (const s of this.scrollies) pinned[s.id] = scrollY >= s.top - 2 && scrollY + vh <= s.bottom - vh * 0.45;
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
    const vh = window.innerHeight;
    const scrolled = scrollY !== this.lastScroll;
    this.lastScroll = scrollY;
    const place = this.locate(scrollY, vh);
    if (this.changed(place)) {
      this.place = place;
      this.report(place);
    }
    if (place.chapter !== this.lastChapter) {
      if (this.lastChapter && this.motion) this.flash = 1;
      this.lastChapter = place.chapter;
      this.rotator?.release();
    }
    const dt = this.lastTick ? Math.min(0.1, (now - this.lastTick) / 1000) : 0;
    this.lastTick = now;
    const turning = this.rotator?.step(dt) ?? false;
    if (!this.introStart) this.introStart = now;
    const intro = this.motion ? smooth((now - this.introStart) / INTRO_MS) : 1;
    const busy = this.dirty || scrolled || turning || this.flash > 0 || intro < 1;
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
      });
      this.placeFollowers();
      this.placeDraws(scrollY, vh);
      this.placeHandle();
      this.placeMarks(scene);
      this.lastDraw = now;
      if (this.root.dataset.live !== "true") this.root.dataset.live = "true";
      this.flash = Math.max(0, this.flash - 0.035);
      this.dirty = false;
    }

    if (!this.visible || document.hidden) return;
    if (busy) this.raf = requestAnimationFrame(this.frame);
    else if (this.motion) {
      const wait = Math.max(0, gap - (performance.now() - this.lastDraw));
      this.timer = window.setTimeout(() => {
        this.timer = 0;
        if (!this.raf) this.raf = requestAnimationFrame(this.frame);
      }, wait);
    }
  };

  /**
   * Keeps a chart drawn round the globe, such as the ring of people online, centred on the globe at every scroll
   * position: it is moved and scaled to the globe's place and size on screen, and fades as the globe grows or shrinks
   * away from the size it was drawn for. Followers are fixed to the screen, so only the canvas's place is read.
   */
  private placeFollowers() {
    const view = this.stage?.view;
    const list = this.root.querySelectorAll<HTMLElement>("[data-follow]");
    if (!view || !list.length) return;
    const canvas = this.canvas.getBoundingClientRect();
    for (const el of list) {
      const cx = Number(el.dataset.cx);
      const cy = Number(el.dataset.cy);
      const r = Number(el.dataset.r) || 1;
      const k = view.r / r;
      const dx = canvas.left + view.x - cx;
      const dy = canvas.top + view.y - cy;
      el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${k.toFixed(4)})`;
      el.style.opacity = String(clamp(1 - Math.abs(k - 1) * 2.5) * (view.on > 0.5 ? 1 : 0));
    }
  }

  /**
   * A chart that draws with the scroll, such as the population line, is written in over the first half of its pinned
   * stretch, so it is always complete well before the picture hides, and never races the reader.
   */
  private placeDraws(scrollY: number, vh: number) {
    for (const s of this.scrollies) {
      if (!s.draw) continue;
      const p = clamp((scrollY - s.top) / Math.max(1, (s.bottom - s.top - vh) * 0.5));
      const text = p.toFixed(3);
      if (s.draw.style.getPropertyValue("--draw") !== text) s.draw.style.setProperty("--draw", text);
    }
  }

  /** Lays the focusable, draggable handle over the globe, and keeps its accessible value in step. */
  private placeHandle() {
    const el = this.options.handle;
    const view = this.stage?.view;
    if (!el || !view) return;
    const usable = view.on > 0.5 && view.r > 24;
    el.style.visibility = usable ? "visible" : "hidden";
    if (!usable) return;
    const r = view.r;
    el.style.transform = `translate(${view.x - r}px, ${view.y - r}px)`;
    el.style.width = el.style.height = `${2 * r}px`;
    this.rotator?.setRadius(view.r);
    const lon = Math.round(view.lon);
    const lat = Math.round(view.lat);
    const text = `Centred on ${Math.abs(lat)}° ${lat >= 0 ? "north" : "south"}, ${Math.abs(lon)}° ${lon >= 0 ? "east" : "west"}`;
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
    const route = stage.route();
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
    // Labels on the scene give way to a chart: they fade as the scene dims behind it.
    const clear = clamp(1 - Math.max(0, s.dim - 0.2) * 4);
    // The year beside the globe and the chapter's big number both come from the share of points lit, so they agree.
    const shown = countAt(s.share, this.options.population);
    const year = this.marks.get("year");
    const yearText = String(shown.year);
    if (year && yearText !== this.yearText) {
      this.yearText = yearText;
      year.textContent = yearText;
    }
    const countText = (shown.people / 1e9).toFixed(1);
    if (this.count && countText !== this.countText) {
      this.countText = countText;
      this.count.textContent = countText;
    }
    // Below the globe on wide screens; above it on narrow ones, where the chapter's words sit below.
    put("year", v.x, v.narrow ? v.y - v.r - 54 : v.y + v.r + 18, s.people > 0.5 ? (1 - s.horizon) * v.on : 0, true);
    put("moon", v.x + v.r * 1.75, v.y - v.r * 0.55 - v.r * 0.27 - 22, s.moon * v.on);
    const routeOn = stage.routeOn * clear;
    put("earth", v.x + 12, v.y - 8, v.r < 12 ? Math.max(routeOn, s.beam) * v.on : 0);
    put("jupiter", route.jupiter[0], route.jupiter[1] + 26, routeOn);
    put("saturn", route.saturn[0], route.saturn[1] + 24, routeOn);
    put("helio", route.helio[0] + 14, route.helio[1] - 30, routeOn * s.veil * clamp((s.path - route.at.helio + 0.08) / 0.1));
    put("probe", route.probe[0] - 12, route.probe[1] - 30, routeOn * clamp((s.path - 0.95) * 20));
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
  }
}
