<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import { t } from "$lib/i18n.svelte";

  /**
   * The top of a lesson: a cross back to the path, how far along it is and, for truco, the
   * machete. The level's name is not here: the reader just tapped it, and the step's own title
   * is the heading.
   */
  let {
    back,
    title,
    at,
    total,
    cheats = false,
    oncheats,
  }: {
    back: string;
    title: string;
    at: number;
    total: number;
    cheats?: boolean;
    oncheats?: () => void;
  } = $props();

  const round =
    "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-amber-100 hover:bg-black/25 focus-visible:outline-2 focus-visible:outline-amber-300";
</script>

<header class="-mx-2 -mt-2 flex items-center gap-2">
  <h1 class="sr-only">{title}</h1>
  <a href={back} class={round} aria-label={t("learn.backToPath")} title={t("learn.backToPath")}>
    <Icon name="close" class="h-6 w-6" />
  </a>
  <div
    class="h-2.5 flex-1 overflow-hidden rounded-full bg-black/40"
    role="progressbar"
    aria-valuemin={0}
    aria-valuemax={total}
    aria-valuenow={at}
    aria-label={t("learn.step", { n: at, total })}
  >
    <div
      class="h-full rounded-full bg-amber-400 transition-all"
      style="width: {(at / total) * 100}%"
    ></div>
  </div>
  {#if oncheats}
    <button
      type="button"
      class="{round} {cheats ? 'bg-amber-400 text-amber-950 hover:bg-amber-300' : ''}"
      aria-label={t("learn.cheats.title")}
      title={t("learn.cheats.title")}
      aria-pressed={cheats}
      onclick={oncheats}><Icon name="notes" class="h-5 w-5" /></button
    >
  {:else}
    <!-- Keeps the bar centred. -->
    <span class="w-2" aria-hidden="true"></span>
  {/if}
</header>
