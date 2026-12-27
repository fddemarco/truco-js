<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import type { MessageKey } from "$lib/i18n.svelte";
  import type { Hero } from "../story.svelte";
  import Balloon from "./Balloon.svelte";
  import { PAGE, pagesOf, SILENT, type ComicId } from "./comics";

  // A comic over the whole window: a tap brings the next drawing, and after the last one of a page
  // the page turns. Where two pages fit side by side they are open like a book's.
  let { comic, hero, onDone }: { comic: ComicId; hero: Hero; onDone: () => void } = $props();

  /** Above the pages and under them, in pixels. */
  const BARS = 116;

  let width = $state(innerWidth);
  let height = $state(innerHeight);
  const pages = $derived(pagesOf(comic, hero));
  const wide = $derived(Math.min(width, ((height - BARS) * PAGE.width) / PAGE.height));
  const open = $derived(width >= wide * 2 + 24 ? 2 : 1);

  /** How many drawings are there to see, counted from the first page. */
  let seen = $state(1);
  const total = $derived(pages.flat().length);
  const before = $derived(pages.map((_, i) => pages.slice(0, i).flat().length));
  const current = $derived(before.findLastIndex((count) => count < seen));
  const first = $derived(current - (current % open));

  // The next page's drawings are here before it turns.
  $effect(() => {
    for (const { src } of pages.flat()) new Image().src = src;
  });

  function next() {
    if (seen >= total) onDone();
    else seen += 1;
  }
  const say = (key: string) => t(`truco.comic.${comic}.${key}` as MessageKey);
</script>

<svelte:window bind:innerWidth={width} bind:innerHeight={height} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions
  (the button does the same for a keyboard) -->
<dialog
  class="theme-table"
  aria-label={t("truco.comic.title")}
  oncancel={(event) => {
    event.preventDefault();
    onDone();
  }}
  onclick={next}
  onmousedown={(event) => event.preventDefault()}
  onkeydown={(event) => event.key === "ArrowRight" && next()}
  {@attach (el) => el.showModal()}
>
  <div class="bar">
    <button
      type="button"
      class="skip"
      onclick={(event) => {
        event.stopPropagation();
        onDone();
      }}>{t("truco.comic.skip")}</button
    >
  </div>
  <div class="pages" aria-live="polite">
    {#each pages.slice(first, first + open) as page, p (first + p)}
      <section class="page" style:width="{wide}px">
        {#each page as { id, box, src, words }, i (id)}
          {#if before[first + p] + i < seen}
            <img
              {src}
              alt={SILENT[comic].includes(id) ? say(`${id}.alt`) : ""}
              style:left="{(box[0] / PAGE.width) * 100}%"
              style:top="{(box[1] / PAGE.height) * 100}%"
              style:width="{(box[2] / PAGE.width) * 100}%"
              style:height="{(box[3] / PAGE.height) * 100}%"
            />
          {/if}
        {/each}
        <!-- Over all the drawings: a balloon can come out of its own. -->
        {#each page as { id, words }, i (id)}
          {#if before[first + p] + i < seen}
            {#each words as each (each.text)}
              <div class="words"><Balloon words={each} text={say(each.text)} /></div>
            {/each}
          {/if}
        {/each}
      </section>
    {/each}
  </div>
  <div class="bar">
    <!-- svelte-ignore a11y_autofocus -->
    <button type="button" class="btn btn-primary go" autofocus
      >{t(seen >= total ? "truco.comic.end" : "truco.comic.next")}</button
    >
  </div>
</dialog>

<style>
  dialog {
    display: flex;
    width: 100vw;
    max-width: none;
    height: 100dvh;
    max-height: none;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    background: #17100f;
    cursor: pointer;
    user-select: none;
  }
  .bar {
    display: flex;
    width: 100%;
    height: 58px;
    flex: none;
    align-items: center;
    justify-content: center;
    padding-inline: 0.75rem;
  }
  .skip {
    min-height: 2.75rem;
    margin-left: auto;
    padding-inline: 0.75rem;
    color: #fff4e2;
    font-weight: 700;
  }
  .go {
    min-width: 11rem;
    min-height: 2.75rem;
    justify-content: center;
    font-size: 1.05rem;
  }
  .pages {
    display: flex;
    gap: 12px;
  }
  .page {
    position: relative;
    overflow: hidden;
    aspect-ratio: 900 / 1600;
    background: #f6ecd6;
    container-type: inline-size;
    animation: turn 0.35s ease-out;
  }
  img {
    position: absolute;
    animation: draw 0.28s cubic-bezier(0.2, 1.3, 0.5, 1);
  }
  .words {
    position: absolute;
    inset: 0;
    animation: say 0.22s ease-out 0.22s backwards;
  }
  @keyframes turn {
    from {
      opacity: 0;
      transform: translateX(24px);
    }
  }
  @keyframes draw {
    from {
      opacity: 0;
      transform: scale(0.93);
    }
  }
  @keyframes say {
    from {
      opacity: 0;
      transform: translateY(1.2cqw);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .page,
    img,
    .words {
      animation: none;
    }
  }
</style>
