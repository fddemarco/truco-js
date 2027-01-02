<script lang="ts">
  import { i18n, t } from "$lib/i18n.svelte";
  import { MATERIALS } from "./levels";
  import { medalSrc } from "./medal";
  import { unlocked } from "./notices.svelte";

  // An achievement just won comes down from the top of the window, over any page, and leaves by
  // itself; several come one after the other. A tap goes to it in its page, where its matchsticks
  // are collected, and the page says the rest.
  const SHOWN_MS = 3000;
  const first = $derived(unlocked.held ? undefined : unlocked.waiting[0]);

  $effect(() => {
    if (!first) return;
    const over = setTimeout(() => unlocked.next(), SHOWN_MS);
    return () => clearTimeout(over);
  });
</script>

<div class="place" role="status" style:--shown="{SHOWN_MS}ms">
  {#if first}
    {@const { game, achievement, level } = first}
    {#key first}
      <a
        href="/{game}/achievements#achievement-{achievement.id}"
        class="unlocked"
        data-testid="unlocked"
        onclick={() => unlocked.clear()}
      >
        <img src={medalSrc(level.material, achievement.glyph)} alt="" class="h-14 w-14 shrink-0" />
        <span class="min-w-0">
          <span class="block text-xs font-bold tracking-wide text-amber-300 uppercase"
            >{t("achievements.unlocked")}</span
          >
          <span class="block text-lg leading-tight font-black">{achievement.name[i18n.locale]}</span
          >
          {#if level.material}
            <span class="block text-sm text-amber-100/85"
              >{MATERIALS[level.material][i18n.locale]}</span
            >
          {/if}
        </span>
      </a>
    {/key}
  {/if}
</div>

<style>
  .place {
    position: fixed;
    inset: max(0.6rem, env(safe-area-inset-top)) 0.75rem auto;
    z-index: 68;
    display: flex;
    justify-content: center;
    pointer-events: none;
  }
  .unlocked {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    width: min(22rem, 100%);
    padding: 0.5rem 1.25rem 0.5rem 0.6rem;
    border: 2px solid var(--table-accent);
    border-radius: 1.25rem;
    background: linear-gradient(160deg, var(--table-glass), var(--table-well));
    color: var(--table-bright);
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.55);
    pointer-events: auto;
    animation:
      down 0.45s cubic-bezier(0.2, 1.3, 0.4, 1) both,
      up 0.3s ease-in calc(var(--shown) - 0.3s) forwards;
  }
  .unlocked:focus-visible {
    outline: 3px solid var(--table-bright);
    outline-offset: 2px;
  }
  @keyframes down {
    from {
      transform: translateY(-160%);
    }
  }
  @keyframes up {
    to {
      transform: translateY(-160%);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .unlocked {
      animation: none;
    }
  }
</style>
