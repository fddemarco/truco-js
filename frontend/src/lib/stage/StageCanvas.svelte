<script lang="ts" generics="T extends Table3D">
  import { onMount } from "svelte";
  import { log } from "$lib/log";
  import { calm } from "./ease";
  import type { Insets } from "./stage";
  import type { Drag, Table3D } from "./table";

  /**
   * The canvas a 3D table is drawn on, filling its box. `open` loads the scene (a dynamic
   * import, so three.js comes only here) and makes it; `onready` gets it, `onfail` is called
   * when it can't be drawn. A tap goes to the table; dragging moves what the table lets the
   * pointer take hold of, or else turns the head a little, and letting go brings it back.
   */
  interface Props {
    label: string;
    open: (canvas: HTMLCanvasElement, insets: () => Insets) => Promise<T>;
    onready: (table: T) => void;
    onfail: () => void;
    /** The controls over the canvas, by the edge they cover. */
    edges: () => Partial<Record<keyof Insets, HTMLElement | null | undefined>>;
  }
  let { label, open, onready, onfail, edges }: Props = $props();

  let canvas: HTMLCanvasElement;
  let table: T | null = null;

  /** How far each control reaches in from its edge. */
  function insets(): Insets {
    const box = canvas.getBoundingClientRect();
    const at = edges();
    const rect = (edge: keyof Insets) => at[edge]?.getBoundingClientRect();
    const [top, right, bottom, left] = [rect("top"), rect("right"), rect("bottom"), rect("left")];
    return {
      top: top ? Math.max(0, top.bottom - box.top) : 0,
      right: right ? Math.max(0, box.right - right.left) : 0,
      bottom: bottom ? Math.max(0, box.bottom - bottom.top) : 0,
      left: left ? Math.max(0, left.right - box.left) : 0,
    };
  }

  onMount(() => {
    let gone = false;
    open(canvas, insets).then(
      (made) => {
        if (gone) return made.dispose();
        table = made;
        onready(made);
      },
      (error: unknown) => {
        log.warn("stage.failed", { error: String(error) });
        if (!gone) onfail();
      },
    );
    return () => {
      gone = true;
      table?.dispose();
    };
  });

  let press: { x: number; y: number; moved: boolean; drag: Drag | null } | null = null;

  function onpointerdown(e: PointerEvent) {
    press = { x: e.clientX, y: e.clientY, moved: false, drag: table?.grab(e) ?? null };
    canvas.setPointerCapture(e.pointerId);
  }
  function onpointermove(e: PointerEvent) {
    if (!table) return;
    if (press) {
      const [dx, dy] = [e.clientX - press.x, e.clientY - press.y];
      press.moved ||= Math.hypot(dx, dy) > 8;
      if (press.drag) {
        if (press.moved) press.drag.move(e);
      } else if (press.moved && !calm()) table.stage.lookAt(-dx * 0.0025, dy * 0.002);
    } else if (e.pointerType === "mouse" && !calm()) {
      // A mouse just moving over the table: a hint of depth, a degree or two.
      table.stage.lookAt(
        (e.clientX / innerWidth - 0.5) * -0.05,
        (e.clientY / innerHeight - 0.5) * 0.03,
      );
    }
  }
  function onpointerup(e: PointerEvent) {
    const tapped = press && !press.moved && !press.drag;
    press?.drag?.drop(press.moved);
    press = null;
    table?.stage.lookAt(0, 0);
    if (tapped) table?.tap(e);
  }
  function onpointercancel() {
    press?.drag?.drop(true);
    press = null;
    table?.stage.lookAt(0, 0);
  }
</script>

<canvas
  bind:this={canvas}
  aria-label={label}
  {onpointerdown}
  {onpointermove}
  {onpointerup}
  {onpointercancel}
></canvas>

<style>
  canvas {
    display: block;
    width: 100%;
    height: 100%;
    touch-action: none;
  }
</style>
