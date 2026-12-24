<script lang="ts">
  import { page } from "$app/state";
  import { cardSrc } from "$lib/cards";
  import { t } from "$lib/i18n.svelte";
  import { gameAt, isCardGame, lookAt } from "$lib/look/look.svelte";
  import { LOOKS, profile, updateProfile, type Look } from "$lib/profile.svelte";
  import { origin } from "$lib/settings/origin.svelte";

  // How the games look ($lib/look), each choice shown as a small table: `data-look` gives a
  // preview the look's own floor, felt and accent. It applies at once: over a table, the table
  // behind the menu changes.
  // In a game without cards (at its table, or in the settings opened from it), arcade does
  // nothing: it isn't offered, and the one chosen is the look that game has.
  const path = $derived(
    page.url.pathname.startsWith("/settings") ? origin.path : page.url.pathname,
  );
  const game = $derived(gameAt(path));
  const looks = $derived(LOOKS.filter((l) => l !== "arcade" || !game || isCardGame(game)));
  const shown = $derived(game ? lookAt(path) : profile.look);
  const HAND = [cardSrc(1, "espada"), cardSrc(7, "oro"), cardSrc(12, "copa")];
  const choose = (look: Look) => updateProfile({ look });
</script>

<div
  class="grid grid-cols-2 gap-3 sm:grid-cols-3"
  role="radiogroup"
  aria-label={t("settings.look")}
>
  {#each looks as look (look)}
    {@const on = shown === look}
    <button
      type="button"
      role="radio"
      aria-checked={on}
      data-testid="look-{look}"
      class="flex flex-col overflow-hidden rounded-xl border-2 text-left transition {on
        ? 'border-indigo-500 bg-indigo-50'
        : 'border-slate-200 hover:border-slate-300'}"
      onclick={() => choose(look)}
    >
      <span class="preview" data-look={look} aria-hidden="true">
        {#each HAND as src, i (src)}
          <img
            {src}
            alt=""
            style="rotate: {(i - 1) * 9}deg; translate: 0 {Math.abs(i - 1) * 6}px"
          />
        {/each}
        <span class="chip"></span>
      </span>
      <span class="p-2.5 text-center font-semibold">{t(`look.${look}`)}</span>
    </button>
  {/each}
</div>

<style>
  .preview {
    position: relative;
    display: flex;
    height: 7rem;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }
  .preview img {
    width: 3rem;
    margin-inline: -0.35rem;
  }
  .chip {
    position: absolute;
    right: 0.6rem;
    bottom: 0.7rem;
    width: 2.6rem;
    height: 1.1rem;
    border-radius: 0.35rem;
  }
  .preview {
    background: var(--table-felt);
    box-shadow: var(--table-felt-shade);
    border-bottom: 0.6rem solid var(--table-panel);
  }
  .chip {
    background: linear-gradient(var(--table-accent), var(--table-accent-deep));
  }
  /* Arcade has no felt: its paint, still, and a button on its hard shadow. */
  .preview[data-look="arcade"] {
    border: 0;
    box-shadow: none;
    background:
      radial-gradient(ellipse 45% 70% at 25% 30%, #2b7564 60%, transparent 61%),
      radial-gradient(ellipse 40% 60% at 80% 75%, #14313b 60%, transparent 61%), #1f5560;
  }
  .preview[data-look="arcade"] img {
    filter: drop-shadow(0 3px 0 rgb(0 0 0 / 0.4));
  }
  .preview[data-look="arcade"] .chip {
    background: #ffae1a;
    box-shadow: 0 3px 0 rgb(0 0 0 / 0.45);
  }
</style>
