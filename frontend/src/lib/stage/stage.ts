/**
 * The stage of the 3D tables: the renderer, the lamp, the camera and the clock. A game puts its
 * things on it and asks for shots and animations; it knows no game.
 *
 * Nothing is drawn while nothing moves, so a waiting table costs no battery, and a device that
 * can't keep up gets fewer pixels. Only the pages with a 3D table load this module (three.js
 * is about 140 KB): import it from a scene, never from a page (docs/adr/0016).
 */
import * as THREE from "three";
import { calm, clamp, ease, mixed } from "./ease";
import { disposeAll, makeLook, vec } from "./surfaces";

/**
 * What the camera shows: a box around `x`, `side` wide each way, `top` high, from `back` to
 * `front`, which must fit in the part of the window no control covers. It is seen from `tilt`
 * radians above the table (0 is eye level, π/2 straight down). `spread` is how wide the lamp
 * shines.
 */
export interface Shot {
  x?: number;
  side: number;
  top: number;
  back: number;
  front: number;
  tilt: number;
  height?: number;
  spread?: number;
}
/** A shot, or how to work it out: it is asked again when the window changes. */
export type Shots = Shot | (() => Shot);

/** How much of each edge of the canvas the controls cover, in CSS pixels. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface Pose {
  target: THREE.Vector3;
  distance: number;
  tilt: number;
  spread: number;
}

const LAMP = 1500;
const FILL = 0.95;
const REFLECTIONS = 0.7;

export class Stage {
  readonly canvas: HTMLCanvasElement;
  readonly scene = new THREE.Scene();
  readonly look = makeLook();
  /** While cups are shuffled the camera must not move at all. */
  steady = false;
  lampPower = 1;
  /** Everything that lights the table but the lamp, from 0 to 1. */
  ambient = 1;
  /** The table's things that depend on the window's shape. */
  onLayout: ((tall: boolean) => void) | null = null;
  /** The light moved: `x` is what it shines on, `tilt` how far the camera looks down. */
  onAim: ((x: number, tilt: number) => void) | null = null;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly camera = new THREE.PerspectiveCamera(24, 1, 2, 160); // long lens: no distortion
  private readonly insets: () => Insets;
  private readonly key = new THREE.SpotLight("#ffd29a", LAMP, 60, 0.6, 0.95, 2);
  private readonly fill = new THREE.DirectionalLight("#ffdcb8", FILL);
  private readonly rim = new THREE.DirectionalLight("#7d9cff", 0.7);
  private readonly resize: ResizeObserver;
  private readonly ticks = new Set<(dt: number) => void>();
  private readonly head = { yaw: 0, tilt: 0, toYaw: 0, toTilt: 0 };
  private pose: Pose = { target: vec(0, 0, 0), distance: 30, tilt: 0.3, spread: 0.55 };
  private shot: Shots | null = null;
  private size: readonly [w: number, h: number] = [0, 0];
  private ratio = Math.min(devicePixelRatio, 2);
  private frame = 0;
  private last = 0;
  private slow: number[] = [];
  private turn = 0;
  private closed = false;

  constructor(canvas: HTMLCanvasElement, insets: () => Insets) {
    this.canvas = canvas;
    this.insets = insets;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.scene.background = new THREE.Color("#080403");
    this.light();
    this.resize = new ResizeObserver(() => {
      // It also reports the first size, which must not cut the opening move short.
      const { clientWidth: w, clientHeight: h } = canvas;
      if (w !== this.size[0] || h !== this.size[1]) this.cut();
    });
    this.resize.observe(canvas);
    // A phone can take the graphics away while the app is in the background.
    canvas.addEventListener("webglcontextrestored", this.draw);
  }

  /** A window taller than wide. The table is laid out by it, never by which controls show. */
  get tall(): boolean {
    return this.canvas.clientWidth < this.canvas.clientHeight;
  }

  dispose(): void {
    this.closed = true;
    cancelAnimationFrame(this.frame);
    this.ticks.clear();
    this.resize.disconnect();
    this.canvas.removeEventListener("webglcontextrestored", this.draw);
    disposeAll(this.scene, this.look);
    this.scene.environment?.dispose();
    this.key.dispose();
    this.renderer.dispose();
  }

  // --- light ----------------------------------------------------------------------------

  private light(): void {
    // Reflections: a dark room with a warm lamp overhead and a cool window to one side.
    const room = new THREE.Scene();
    const glow = (colour: string, power: number, w: number, h: number, at: THREE.Vector3) => {
      const material = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colour).multiplyScalar(power),
        side: THREE.DoubleSide,
      });
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
      panel.position.copy(at);
      panel.lookAt(0, 0, 0);
      room.add(panel);
    };
    room.background = new THREE.Color("#1a100a");
    glow("#ffc67a", 14, 3, 3, vec(-2, 6, -2));
    glow("#8fb0ff", 3, 2.5, 5, vec(7, 2.5, -4));
    glow("#ff9a4a", 1.6, 8, 1.2, vec(0, 1.5, 8));
    const reflections = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = reflections.fromScene(room, 0.03).texture;
    this.scene.environmentIntensity = REFLECTIONS;
    reflections.dispose();

    // Key: the lamp, warm, from behind and above, so the tops of things are what shines.
    // Fill: dim, from the player's side, so fronts stay readable. Rim: the window, cool.
    const { key } = this;
    key.castShadow = true;
    key.shadow.mapSize.setScalar(Math.min(innerWidth, innerHeight) > 600 ? 2048 : 1024);
    key.shadow.camera.near = 8;
    key.shadow.camera.far = 32;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.03;
    key.shadow.radius = 4;
    for (const light of [key, this.fill, this.rim]) this.scene.add(light, light.target);
  }

  /** The light follows the game: the lamp hangs over whatever the shot looks at. */
  private aimLights(): void {
    const { x } = this.pose.target;
    this.key.position.set(x - 3.5, 16, -4);
    this.key.target.position.set(x, 0, -0.4);
    this.key.angle = this.pose.spread;
    this.key.intensity = LAMP * this.lampPower;
    this.fill.position.set(x + 3, 12, 16);
    this.fill.target.position.set(x, 0, 0);
    this.fill.intensity = FILL * (0.4 + 0.6 * this.lampPower) * this.ambient;
    this.scene.environmentIntensity = REFLECTIONS * this.ambient;
    this.rim.position.set(x + 14, 6, -12);
    this.rim.target.position.set(x, 0, 0);
    this.onAim?.(x, this.pose.tilt);
  }

  // --- camera ---------------------------------------------------------------------------

  /** The part of the canvas no control covers. */
  private free() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const { top, right, bottom, left } = this.insets();
    return {
      x: left,
      y: top,
      w: Math.max(1, w - left - right),
      h: Math.max(1, h - top - bottom),
    };
  }

  private place({ target, distance }: Pose, tilt: number, yaw: number): THREE.Vector3 {
    const flat = Math.cos(tilt) * distance;
    return vec(
      target.x + Math.sin(yaw) * flat,
      target.y + Math.sin(tilt) * distance,
      target.z + Math.cos(yaw) * flat,
    );
  }

  /** The nearest pose from which the whole shot fits. */
  private fit(shot: Shots): Pose {
    const s = typeof shot === "function" ? shot() : shot;
    const { x = 0, side, top, back, front, tilt, height = 0, spread = 0.55 } = s;
    const free = this.free();
    const camera = new THREE.PerspectiveCamera(this.camera.fov, free.w / free.h, 1, 300);
    const pose: Pose = { target: vec(x, height, (back + front) / 2), distance: 10, tilt, spread };
    const corners = [x - side, x + side].flatMap((cx) =>
      [0, top].flatMap((y) => [back, front].map((z) => vec(cx, y, z))),
    );
    const point = new THREE.Vector3();
    for (; pose.distance < 120; pose.distance += 0.25) {
      camera.position.copy(this.place(pose, tilt, 0));
      camera.lookAt(pose.target);
      camera.updateMatrixWorld();
      const inside = corners.every((c) => {
        point.copy(c).project(camera);
        return Math.abs(point.x) < 0.97 && Math.abs(point.y) < 0.95;
      });
      if (inside) break;
    }
    return pose;
  }

  /** Shows a shot at once: the first one, or the current one after the window changed. */
  cut(shot: Shots | null = this.shot): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (this.closed || !shot || !w || !h) return;
    this.turn++;
    this.size = [w, h];
    this.renderer.setSize(w, h, false);
    this.onLayout?.(this.tall);
    this.shot = shot;
    this.pose = this.fit(shot);
    this.draw();
  }

  /** Moves the camera to a shot. */
  async go(shot: Shots, seconds = 0.9): Promise<void> {
    this.shot = shot;
    if (calm() || !seconds) return this.cut();
    const turn = ++this.turn;
    this.onLayout?.(this.tall);
    const from = this.pose;
    const to = this.fit(shot);
    await this.animate(seconds, (t) => {
      if (turn !== this.turn) return; // a newer shot took over
      const k = ease(t);
      this.pose = {
        target: from.target.clone().lerp(to.target, k),
        distance: mixed(from.distance, to.distance, k),
        tilt: mixed(from.tilt, to.tilt, k),
        spread: mixed(from.spread, to.spread, k),
      };
    });
  }

  private shoot(): void {
    const free = this.free();
    const { camera, head, pose } = this;
    camera.aspect = free.w / free.h;
    camera.position.copy(this.place(pose, clamp(pose.tilt + head.tilt, 0.12, 1.5), head.yaw));
    camera.lookAt(pose.target);
    // The shot fills the free part; the rest of the table shows around it, under the controls.
    const { clientWidth: w, clientHeight: h } = this.canvas;
    camera.setViewOffset(free.w, free.h, -free.x, -free.y, w, h);
    this.aimLights();
  }

  /** Where the player turns their head to look, in radians. It comes back with `lookAt(0, 0)`. */
  lookAt(yaw: number, tilt: number): void {
    this.head.toYaw = this.steady ? 0 : clamp(yaw, -0.5, 0.5);
    this.head.toTilt = this.steady ? 0 : clamp(tilt, -0.3, 0.3);
    this.draw();
  }

  /** The middle of the picture, `distance` in front of the player's eyes and `drop` below. */
  before(distance: number, drop = 0): THREE.Vector3 {
    const { camera } = this;
    const [right, up, back] = [vec(0, 0, 0), vec(0, 0, 0), vec(0, 0, 0)];
    camera.updateMatrixWorld();
    camera.matrixWorld.extractBasis(right, up, back);
    return camera.position.clone().addScaledVector(back, -distance).addScaledVector(up, -drop);
  }

  /** Eases the head toward where the player looks. True while it still moves. */
  private turnHead(dt: number): boolean {
    const { head } = this;
    if (this.steady) head.toYaw = head.toTilt = 0;
    const k = 1 - Math.exp(-dt * 9);
    head.yaw += (head.toYaw - head.yaw) * k;
    head.tilt += (head.toTilt - head.tilt) * k;
    return Math.abs(head.toYaw - head.yaw) + Math.abs(head.toTilt - head.tilt) > 0.0008;
  }

  // --- clock ----------------------------------------------------------------------------

  /** Draws one frame soon, and goes on while something moves. */
  draw = (): void => {
    if (this.frame || this.closed) return;
    this.frame = requestAnimationFrame((now) => {
      this.frame = 0;
      const dt = Math.min((now - this.last) / 1000, 1);
      this.last = now;
      const turning = this.turnHead(Math.min(dt, 0.05));
      for (const tick of [...this.ticks]) tick(dt);
      this.shoot();
      this.renderer.render(this.scene, this.camera);
      if (this.ticks.size || turning) {
        this.watch(dt);
        this.draw();
      } else this.slow = [];
    });
  };

  /** A device that can't keep up gets fewer pixels, a step at a time, not a jerky table. */
  private watch(dt: number): void {
    if (dt > 0.2) return;
    this.slow.push(dt);
    if (this.slow.length < 40) return;
    const mean = this.slow.slice(5).reduce((a, b) => a + b) / (this.slow.length - 5);
    this.slow = [];
    if (mean <= 0.024 || this.ratio <= 1) return;
    this.ratio = Math.max(1, this.ratio - 0.35);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight, false);
  }

  /** Calls `step` every frame with the seconds since the last one, until it says it is done. */
  loop(step: (dt: number) => boolean): Promise<void> {
    return new Promise((done) => {
      let first = true;
      const tick = (dt: number) => {
        // The clock was stopped until now: the first frame is the start.
        const over = step(first ? 0 : dt);
        first = false;
        if (!over) return;
        this.ticks.delete(tick);
        done();
      };
      this.ticks.add(tick);
      this.draw();
    });
  }

  /**
   * Runs `step(t)` with t from 0 to 1 over `seconds`. `maxDt` caps how much one frame may
   * advance: with it, a stutter slows the motion down instead of skipping part of it.
   */
  async animate(seconds: number, step: (t: number) => void, maxDt = 1): Promise<void> {
    if (seconds <= 0) {
      step(1);
      this.draw();
      return;
    }
    let t = 0;
    await this.loop((dt) => {
      t = Math.min(1, t + Math.min(dt, maxDt) / seconds);
      step(t);
      return t === 1;
    });
  }

  wait = (seconds: number): Promise<void> => this.animate(seconds, () => {});

  /** Where the pointer touches the level plane at height `y`. */
  touch(event: MouseEvent, y = 0): THREE.Vector3 | null {
    return this.ray(event).ray.intersectPlane(new THREE.Plane(vec(0, 1, 0), -y), vec(0, 0, 0));
  }

  private ray(event: MouseEvent): THREE.Raycaster {
    const r = this.canvas.getBoundingClientRect();
    const at = new THREE.Vector2(
      ((event.clientX - r.left) / r.width) * 2 - 1,
      1 - ((event.clientY - r.top) / r.height) * 2,
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(at, this.camera);
    return ray;
  }

  /** The first object of `list` under the pointer. */
  pick<T extends THREE.Object3D>(event: MouseEvent, list: readonly T[]): T | null {
    const hits = this.ray(event).intersectObjects([...list], true);
    let node: THREE.Object3D | null = hits[0]?.object ?? null;
    for (; node; node = node.parent) {
      const found = list.find((o) => o === node);
      if (found) return found;
    }
    return null;
  }
}
