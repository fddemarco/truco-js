<script lang="ts">
  import { t } from "$lib/i18n.svelte";

  // What the squares that multiply do, beside the board and in the lessons.
  const kinds = [
    { shape: "circle", n: 2, label: "wordboard.square.letter" },
    { shape: "circle", n: 3, label: "wordboard.square.letter" },
    { shape: "diamond", n: 2, label: "wordboard.square.word" },
    { shape: "diamond", n: 3, label: "wordboard.square.word" },
  ] as const;
</script>

<ul class="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-amber-100/80" data-testid="legend">
  {#each kinds as { shape, n, label } (label + n)}
    <li class="flex items-center gap-2">
      <span class="sign"><span class="{shape} {n === 3 ? 'full' : ''}"></span></span>
      {t(label, { n })}
    </li>
  {/each}
</ul>

<style>
  .sign {
    position: relative;
    width: 1.4rem;
    height: 1.4rem;
    flex: none;
    border-radius: 8%;
    background: #1d3b66;
  }
  .circle,
  .diamond {
    position: absolute;
    inset: 16%;
    border: 2px solid #7cc4d8;
    border-radius: 50%;
  }
  .circle.full {
    background: #7cc4d8;
  }
  .diamond {
    inset: 21%;
    border-color: #e8a94a;
    border-radius: 10%;
    rotate: 45deg;
  }
  .diamond.full {
    background: #e8a94a;
  }
</style>
