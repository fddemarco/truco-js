<script lang="ts">
  import { tick } from "svelte";

  /**
   * The app's one tooltip: what the pointer is on says its `title` at once, over everything
   * (a popover, so no panel cuts it and a modal dialog is under it). The browser's own waits
   * about half a second and can't be told not to. Components keep writing a plain `title`: while
   * the pointer is on the element its title is taken away, so the browser's never shows, and put
   * back when it leaves. Fingers have no hover and get none.
   */

  const GAP = 6;
  const EDGE = 8;

  let tip = $state<HTMLElement>();
  let text = $state("");
  let place = $state({ left: 0, top: 0 });

  // The element whose title is taken, and the title to give back (null: it lost it meanwhile).
  let owner: Element | null = null;
  let taken: string | null = null;
  let labelled = false;
  let open = false;

  // The table changes under a still pointer: a new title is said and taken too.
  const watcher = new MutationObserver(() => {
    const title = owner?.getAttribute("title") ?? null;
    if (!owner || title === "") return; // the one left by `take`
    taken = title;
    if (title === null) return hide();
    owner.setAttribute("title", "");
    if (labelled) owner.setAttribute("aria-label", title);
    if (text) void show(title);
  });

  function take(el: Element, title: string) {
    owner = el;
    taken = title;
    // Empty, not removed: without the attribute the browser would show an outer element's.
    el.setAttribute("title", "");
    // An icon named by its title alone keeps its name.
    labelled = !el.hasAttribute("aria-label") && !el.textContent?.trim();
    if (labelled) el.setAttribute("aria-label", title);
    watcher.observe(el, { attributeFilter: ["title"] });
    void show(title);
  }

  function release() {
    watcher.disconnect();
    if (owner && taken !== null) owner.setAttribute("title", taken);
    if (labelled) owner?.removeAttribute("aria-label");
    owner = taken = null;
    labelled = false;
    hide();
  }

  async function show(title: string) {
    const el = owner;
    text = title;
    await tick();
    if (!tip || !el || el !== owner || !text) return;
    if (!open) tip.showPopover();
    open = true;
    const at = el.getBoundingClientRect();
    const { width, height } = tip.getBoundingClientRect();
    const above = at.top - GAP - height;
    const fit = (v: number, size: number, room: number) =>
      Math.max(EDGE, Math.min(v, room - size - EDGE));
    place = {
      left: fit(at.left + at.width / 2 - width / 2, width, innerWidth),
      top: fit(above >= EDGE ? above : at.bottom + GAP, height, innerHeight),
    };
  }

  function hide() {
    text = "";
    if (open) tip?.hidePopover();
    open = false;
  }

  function over(e: PointerEvent) {
    // Without popovers (an old browser) the titles stay the browser's.
    if (e.pointerType === "touch" || !tip?.showPopover) return;
    let el = e.target instanceof Element ? e.target : null;
    while (el && el !== owner && !el.getAttribute("title")) el = el.parentElement;
    if (el === owner) return;
    release();
    if (el) take(el, el.getAttribute("title")!);
  }

  function out(e: PointerEvent) {
    if (!(e.relatedTarget instanceof Node && owner?.contains(e.relatedTarget))) release();
  }

  $effect(() => release);
</script>

<svelte:document
  onpointerovercapture={over}
  onpointeroutcapture={out}
  onpointerdowncapture={hide}
  onkeydowncapture={(e) => e.key === "Escape" && hide()}
  onscrollcapture={hide}
/>

<!-- Hidden from screen readers, which read the title itself. -->
<div
  bind:this={tip}
  popover="manual"
  aria-hidden="true"
  data-testid="tooltip"
  class="pointer-events-none fixed inset-auto m-0 w-max max-w-72 rounded-lg bg-slate-950/95 px-3 py-2 text-xs leading-snug font-medium whitespace-pre-line text-amber-50 shadow-xl ring-1 ring-amber-200/30"
  style:left="{place.left}px"
  style:top="{place.top}px"
>
  {text}
</div>
