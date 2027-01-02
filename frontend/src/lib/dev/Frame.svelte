<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "$lib/components/Icon.svelte";

  // A window inside the popup, a computer's or a phone's, with a button to go from one to the
  // other. What is in it is laid out at that window's real size, and then made smaller.
  let {
    phone = $bindable(),
    class: cls = "",
    children,
  }: { phone: boolean; class?: string; children: Snippet } = $props();

  const [width, height] = $derived(phone ? [412, 915] : [1280, 720]);
  const other = $derived(phone ? "See on a computer" : "See on a phone");
  let shown = $state(0);
</script>

<div class="relative">
  <div
    class="relative mx-auto overflow-hidden rounded-xl {cls} {phone ? 'h-[60dvh]' : ''}"
    style:aspect-ratio="{width} / {height}"
    bind:clientWidth={shown}
  >
    <!-- What is fixed to the window stays in this box, and so do its measures. -->
    <div
      class="stage"
      style:width="{width}px"
      style:height="{height}px"
      style:transform="scale({shown / width})"
    >
      {@render children()}
    </div>
  </div>
  <button
    type="button"
    class="btn absolute top-2 right-2 min-h-9 px-2 py-1 text-xs"
    aria-label={other}
    title={other}
    onclick={() => (phone = !phone)}
  >
    <Icon name={phone ? "computer" : "phone"} class="h-4 w-4" />
    <span class="hidden sm:inline">{other}</span>
  </button>
</div>

<style>
  .stage {
    --cheer-vw: 1cqw;
    --cheer-vh: 1cqh;
    position: absolute;
    top: 0;
    left: 0;
    transform-origin: 0 0;
    container-type: size;
    contain: layout paint size;
  }
</style>
