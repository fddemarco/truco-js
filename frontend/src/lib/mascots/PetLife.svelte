<script lang="ts">
  import { untrack } from "svelte";
  import { MediaQuery } from "svelte/reactivity";
  import { usedCoat } from "$lib/shop/purse.svelte";
  import { dress } from "./coats";
  import { left as thing, MATCH } from "./drawing";
  import { solids } from "./floor";
  import { isEdge, type HomeStep, type Place, type Point, type Room } from "./acts";
  import { arrive, called, found, hiddenIn, hideOn, next, petted, topOf, walkFrom } from "./home";
  import Mascot from "./Mascot.svelte";
  import { RIGS } from "./rigs";
  import { Player } from "./visit.svelte";
  import type { Box, Pet } from "./visits";

  /**
   * A pet on the home screen: what it does there (home.ts), over the page. It is drawn from its own
   * place, which this holds, as wide as whatever holds it; the page around it is the nearest
   * `data-pet-table`, and its boxes, the covers marked `data-box`. Everything is in px from the
   * place's top left corner, so it scrolls with the page.
   */
  let { who }: { who: Pet } = $props();
  const rig = $derived(RIGS[who]);
  const me = $derived(rig.manner);
  const still = new MediaQuery("(prefers-reduced-motion: reduce)", false);

  /** A drawing's width, in its own units, and where its feet are in it. */
  const UNITS = 300;
  const FEET = { x: 150, y: 180 };
  /** From the dog's feet to the ball he plays with. */
  const BALL = { x: 102, y: -14 };
  /** From the cat's feet to the match, and how far each push takes it. */
  const STICK = { x: 92, y: -5, push: 15 };
  /** The header's buttons are over the page. */
  const HEADER_PX = 76;
  const UPRIGHT = 0.6;
  const WALK_MS = [500, 9000] as const;
  const SCROLLED_MS = 350;

  let slot = $state<HTMLElement>();
  let walker = $state<HTMLElement>();
  let body = $state<HTMLElement>();
  let size = $state(0);
  const unit = $derived(size / UNITS);

  /** Where its feet are, or are going to. */
  let spot = $state({ x: 0, y: 0, angle: 0, ms: 0 });
  /**
   * How fast it really goes, in the drawing's units a second: its feet keep up (mascots.css). They
   * step to the side, so what it goes up or down the page counts for less.
   */
  let speed = $state(150);
  let back = $state(false);
  let at: Place = "home";
  let ball = $state<Point | null>(null);
  /** The ball comes from the finger that threw it, not from the dog. */
  let thrown = false;
  let turn = 0;
  let taps = 0;
  let finds = 0;

  // svelte-ignore state_referenced_locally -- PetAtHome makes another one for another pet
  const player = new Player<HomeStep>(arrive(RIGS[who].manner)[0], begin, end);
  const step = $derived(player.now);
  const depth = $derived(step.depth ?? "out");
  /** What is under the edge doesn't show, and while it gets out neither. */
  const cut = $derived(depth !== "out" || !!step.shakes);

  /** With its eyes over the edge its head shows, and nothing of its body beside it: nor as it goes down. */
  let onlyHead = $state(false);
  const sides = $derived(
    onlyHead
      ? [rig.head.x - rig.head.half, UNITS - rig.head.x - rig.head.half].map((u) => u / 3)
      : [-300, -300],
  );

  /* ---------- The page ---------- */

  interface Cover {
    id: string;
    el: HTMLElement;
    box: Box;
    angle: number;
  }
  const table = () => slot?.closest<HTMLElement>("[data-pet-table]");

  /** The covers of the boxes, as they would be without the turn that each one has. */
  function covers(): Cover[] {
    const from = slot!.getBoundingClientRect();
    return [...(table()?.querySelectorAll<HTMLElement>("[data-box]") ?? [])].map((el) => {
      const r = el.getBoundingClientRect();
      const x = (r.left + r.right) / 2 - from.left;
      const y = (r.top + r.bottom) / 2 - from.top;
      const [w, h] = [el.offsetWidth / 2, el.offsetHeight / 2];
      const turned = getComputedStyle(el.closest(".matchbox") ?? el).transform;
      const m = turned && turned !== "none" ? new DOMMatrixReadOnly(turned) : null;
      return {
        id: el.dataset.box!,
        el,
        box: { left: x - w, right: x + w, top: y - h, bottom: y + h },
        angle: m ? Math.atan2(m.b, m.a) : 0,
      };
    });
  }

  /** What the player sees of the page. */
  function view(): Box {
    const from = slot!.getBoundingClientRect();
    const page = slot!.closest("main")?.getBoundingClientRect();
    const top = Math.max(0, page?.top ?? 0) + HEADER_PX;
    const bottom = Math.min(innerHeight, page?.bottom ?? innerHeight);
    return {
      left: -from.left,
      right: innerWidth - from.left,
      top: top - from.top,
      bottom: bottom - from.top,
    };
  }

  function look(): Room {
    const hub = table();
    if (!slot || !hub || !size) return { home: true, hides: [], tops: [], walk: [] };
    const from = slot.getBoundingClientRect();
    const scene = hub.getBoundingClientRect();
    const [dx, dy] = [scene.left - from.left, scene.top - from.top];
    const taken = solids(hub, slot).map((b) => ({
      left: b.left + dx,
      right: b.right + dx,
      top: b.top + dy,
      bottom: b.bottom + dy,
    }));
    const seen = view();
    const near = covers().filter(
      ({ box }) => box.top - size * 0.25 > seen.top && box.top + size * 0.3 < seen.bottom,
    );
    return {
      home: size * 0.2 > seen.top && size * 0.6 < seen.bottom,
      hides: near.map((c) => hideOn(c.id, c.box, taken, size)),
      tops: near.flatMap((c) => topOf(c.id, c.box, taken, size) ?? []),
      walk: walkFrom(home(), { left: dx, right: dx + scene.width }, taken, size),
    };
  }

  const home = (): Point => ({ x: FEET.x * unit, y: FEET.y * unit });

  function find(place: Place): { x: number; y: number; angle: number } {
    if (!isEdge(place)) return { ...(place === "home" ? home() : place), angle: 0 };
    const cover = covers().find((c) => c.id === place.box);
    if (!cover) return { ...home(), angle: 0 };
    const { left, right, top, bottom } = cover.box;
    const x = (place.along - 0.5) * (right - left) - (place.up ? 0 : rig.head.x - FEET.x) * unit;
    const y = (top - bottom) / 2;
    const [cos, sin] = [Math.cos(cover.angle), Math.sin(cover.angle)];
    return {
      x: (left + right) / 2 + x * cos - y * sin,
      y: (top + bottom) / 2 + x * sin + y * cos,
      angle: cover.angle,
    };
  }

  /** Where it is drawn right now, half way or not. */
  function here(): Point {
    if (!walker || !slot) return spot;
    const style = getComputedStyle(walker).transform;
    if (!style || style === "none") return spot;
    const m = new DOMMatrixReadOnly(style);
    const f = home();
    return { x: m.e + f.x, y: m.f + f.y };
  }

  /* ---------- What it is doing ---------- */

  function begin(step: HomeStep): number {
    const from = here();
    const was = lift;
    onlyHead = step.depth === "eyes" || (step.depth === "down" && was > 0);
    if (step.ball) {
      const to = find(step.ball);
      ball ??= {
        x: to.x + Math.sign(to.x - from.x || 1) * BALL.x * unit,
        y: to.y + BALL.y * unit,
      };
    } else ball = null;
    let ms = step.ms ?? 0;
    if (step.to) {
      const to = find(step.to);
      at = step.to;
      if (step.pose === "walk") {
        const way = Math.hypot(to.x - from.x, to.y - from.y) / (size || 1);
        ms = Math.min(WALK_MS[1], Math.max(WALK_MS[0], (way / me.speed) * 1000));
        speed = (Math.hypot(to.x - from.x, (to.y - from.y) * UPRIGHT) / unit / ms) * 1000;
        back = to.x < from.x;
      }
      spot = { ...to, ms: step.pose === "walk" ? ms : 0 };
    } else if (spot.ms) spot = { ...spot, ...from, ms: 0 };
    // Only to play he stays as he came: standing still they look to the right, as they are drawn.
    if (step.pose !== "walk" && step.pose !== "bow") back = false;
    move(was, liftOf(step), ms);
    if (step.shakes) shake();
    return ms;
  }

  function end() {
    finds = 0;
    if (still.current) player.play(me.rests[turn++ % me.rests.length]);
    else player.play(next(me, turn++, look(), at));
  }

  /** How far down it is, in px. */
  let lift = $state(0);
  function liftOf(step: HomeStep): number {
    if (step.depth === "eyes") return (FEET.y - rig.head.eyes) * unit;
    return step.depth === "down" ? 1.1 * size : 0;
  }
  function move(from: number, to: number, ms: number) {
    lift = to;
    if (from === to) return;
    const hop = -0.13 * size;
    // It jumps to get in and out; its eyes only rise and go down.
    const frames =
      to === 0
        ? [from, { y: hop, offset: 0.55 }, 0]
        : from === 0
          ? [0, { y: hop, offset: 0.35 }, to]
          : [from, to];
    body?.animate?.(
      frames.map((f) =>
        typeof f === "number"
          ? { transform: `translateY(${f}px)` }
          : { transform: `translateY(${f.y}px)`, offset: f.offset },
      ),
      { duration: Math.min(ms, from && to ? 380 : 650), easing: "ease-in-out" },
    );
  }
  /** The box moves with whoever gets in or out of it: the only time one does. */
  function shake() {
    const box = isEdge(at) ? at.box : null;
    const cover = box && covers().find((c) => c.id === box);
    if (!cover) return;
    cover.el.closest(".matchbox")?.parentElement?.animate?.(
      [0, -1.6, 1.4, -0.9, 0.5, 0].map((deg) => ({ transform: `rotate(${deg}deg)` })),
      { duration: 520, delay: 180, easing: "ease-in-out" },
    );
  }

  function tap() {
    if (depth === "eyes") return player.play(found(me, ++finds, look(), at));
    const steps = petted(me, step, [...player.left], taps);
    if (!steps) return;
    taps++;
    player.play(steps);
  }

  /** A tap on the bare table calls it. */
  function call(e: MouseEvent) {
    if (!slot || still.current || depth === "down") return;
    if ((e.target as Element).closest("a, button, input, label, header, dialog")) return;
    const from = slot.getBoundingClientRect();
    const seen = view();
    const tapped = { x: e.clientX - from.left, y: e.clientY - from.top };
    const side = Math.sign(tapped.x - here().x || 1);
    const to = me.ball // the ball falls where the finger was
      ? { x: tapped.x - side * BALL.x * unit, y: tapped.y - BALL.y * unit }
      : { x: tapped.x, y: tapped.y + 0.1 * size };
    const half = size * 0.35;
    to.x = Math.min(seen.right - half, Math.max(seen.left + half, to.x));
    ball = null;
    thrown = true;
    player.play(called(me, to, depth === "eyes"));
  }

  $effect(() => {
    const hub = table();
    untrack(() => {
      spot = { ...find("home"), ms: 0 };
      player.play(arrive(me));
    });
    hub?.addEventListener("click", call);
    return () => {
      hub?.removeEventListener("click", call);
      player.stop();
    };
  });

  // The window or the page's layout changed: it goes with the place where it was.
  $effect(() => {
    void size;
    untrack(() => {
      if (size) spot = { ...find(at), ms: 0 };
    });
  });

  // The page was scrolled and it isn't in sight: it turns up in a box that is.
  let scrolled: ReturnType<typeof setTimeout> | undefined;
  function onscroll() {
    clearTimeout(scrolled);
    scrolled = setTimeout(() => {
      if (!slot || still.current) return;
      const seen = view();
      const { y } = here();
      if (y > seen.top && y - size * 0.3 < seen.bottom) return;
      const steps = hiddenIn(me, look(), at);
      if (steps) player.play(steps);
    }, SCROLLED_MS);
  }
  $effect(() => () => clearTimeout(scrolled));

  // Nobody is looking: it waits, where it is.
  function onvisibilitychange() {
    if (document.hidden) player.stop();
    else player.play([{ ...step, to: undefined, ms: 1500 }, ...player.left]);
  }

  const px = (n: number) => `${n.toFixed(1)}px`;
  const place = $derived(
    `translate(${px(spot.x - FEET.x * unit)}, ${px(spot.y - FEET.y * unit)}) rotate(${spot.angle.toFixed(4)}rad)`,
  );

  /** The ball gets there from the dog, or from over the finger. */
  function fly(el: Element) {
    const to = ball!;
    const from = thrown ? { x: to.x, y: to.y - size } : { x: spot.x, y: to.y };
    thrown = false;
    const at = (p: Point) => `translate(${px(p.x)}, ${px(p.y)})`;
    const up = { x: (from.x + to.x * 2) / 3, y: to.y - size * 0.12 };
    el.animate?.(
      [
        { transform: at(from) },
        { transform: at(to), offset: 0.6 },
        { transform: at(thrown ? to : up), offset: 0.8 },
        { transform: at(to) },
      ],
      {
        duration: 700,
        easing: "ease-in",
      },
    );
  }
  const match = $derived(step.match);
  const matchAt = $derived.by(() => {
    const n = Math.min(match ?? 0, 2);
    return `translate(${px((STICK.x + n * STICK.push) * unit)}, ${px(STICK.y * unit)})`;
  });
  let stick = $state<Element>();
  $effect(() => {
    if (match !== 3 || !stick) return;
    const fall = untrack(() => view().bottom - spot.y) + 60;
    stick.animate?.(
      [
        { transform: matchAt },
        { transform: `${matchAt} translate(${px(26 * unit)}, 0) rotate(20deg)`, offset: 0.25 },
        { transform: `${matchAt} translate(${px(44 * unit)}, ${px(fall)}) rotate(560deg)` },
      ],
      { duration: 1000, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)", fill: "forwards" },
    );
  });
</script>

<svelte:window onscrollcapture={onscroll} />
<svelte:document {onvisibilitychange} />

<div class="slot" bind:this={slot} bind:clientWidth={size}>
  {#if ball}
    <svg
      {@attach fly}
      viewBox="0 0 300 1"
      class="mascot thing"
      style="transform: translate({px(ball.x)}, {px(ball.y)})"
    >
      <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own drawing (drawing.ts) -->
      {@html thing("ball", "")}
    </svg>
  {/if}
  <div
    class="walker"
    class:walking={step.pose === "walk"}
    bind:this={walker}
    data-depth={depth}
    style="transform: {place}; transition-duration: {spot.ms}ms; --speed: {Math.max(
      20,
      speed,
    ).toFixed(0)}"
  >
    <div class="hole" class:cut style="--left: {sides[0]}%; --right: {sides[1]}%">
      <div class="body" bind:this={body} style="transform: translateY({px(lift)})">
        <div class="facing" class:back>
          <Mascot {who} {step} onTap={tap} />
        </div>
      </div>
    </div>
    {#if depth === "eyes"}
      <svg viewBox="0 0 300 200" class="mascot paws" aria-hidden="true">
        {#each [-1, 1] as side (side)}
          <g transform="translate({rig.head.x + side * 40} {FEET.y})">
            <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own drawing (rigs.ts) -->
            {@html dress(who, rig.paw, usedCoat(who))}
          </g>
        {/each}
      </svg>
    {/if}
    {#if match !== undefined}
      <svg
        bind:this={stick}
        viewBox="0 0 300 1"
        class="mascot thing stick"
        style="transform: {matchAt}"
      >
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own drawing (drawing.ts) -->
        {@html MATCH}
      </svg>
    {/if}
  </div>
</div>

<style>
  .slot {
    position: relative;
    aspect-ratio: 3 / 2;
    pointer-events: none;
  }
  .walker {
    position: absolute;
    inset: 0 0 auto;
    transform-origin: 50% 90%;
    transition: transform 0s linear;
  }
  /* Its feet are at 180 of the drawing's 200: a box's edge. */
  .cut {
    clip-path: inset(-300% var(--right) 10% var(--left));
  }
  .facing {
    transform-origin: 50% 90%;
    transition: transform 0.2s ease-in-out;
  }
  .back {
    transform: scaleX(-1);
  }
  @media (prefers-reduced-motion: reduce) {
    .facing {
      transition: none;
    }
  }
  /* On its way over the games it takes no tap of theirs. */
  .walking :global(button) {
    pointer-events: none;
  }
  .paws {
    position: absolute;
    inset: 0;
    animation: grip 0.3s ease-out both;
  }
  .thing {
    position: absolute;
    left: 0;
    top: 0;
  }
  .stick {
    left: 50%;
    top: 90%;
    transition: transform 0.25s ease-out;
  }
  @keyframes grip {
    from {
      opacity: 0;
      transform: translateY(4%);
    }
  }
</style>
