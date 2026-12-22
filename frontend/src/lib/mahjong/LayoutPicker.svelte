<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { clock, recordOf, type Records } from "./game";
  import { LAYOUTS, type Layout, type LayoutId } from "./layouts";

  // The layouts to choose from: each one's shape, how many tiles it has, how hard it is and
  // this device's best time on it.
  let {
    records,
    current,
    onPick,
  }: { records: Records; current: LayoutId; onPick: (id: LayoutId) => void } = $props();

  /** A tile of the drawing: lighter the higher it is, a step up and to the left per layer. */
  const step = 0.3;
  const shade = (l: Layout, z: number) =>
    `hsl(42 70% ${52 + (z / Math.max(1, l.layers - 1)) * 38}%)`;
</script>

<ul class="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
  {#each LAYOUTS as l (l.id)}
    {@const best = recordOf(records, l.id).best}
    <li>
      <button
        type="button"
        class="flex h-full w-full flex-col items-center gap-1 rounded-2xl border p-2.5 text-center transition hover:border-amber-300/60 {l.id ===
        current
          ? 'border-amber-400 bg-amber-400/20'
          : 'border-amber-100/15 bg-black/35'}"
        aria-current={l.id === current ? "true" : undefined}
        onclick={() => onPick(l.id)}
      >
        <svg
          viewBox="{-l.layers * step} {-l.layers * step} {l.width + l.layers * step} {(l.height *
            4) /
            3 +
            l.layers * step}"
          class="h-24 w-full"
          aria-hidden="true"
        >
          {#each l.places as p, i (i)}
            <rect
              x={p.x - p.z * step + 0.08}
              y={(p.y * 4) / 3 - p.z * step + 0.08}
              width="1.84"
              height="2.5"
              rx="0.3"
              fill={shade(l, p.z)}
              stroke="#2a1708"
              stroke-width="0.14"
            />
          {/each}
        </svg>
        <span class="font-black text-amber-50">{t(l.name)}</span>
        <span class="text-xs text-amber-100/75">
          {t("mahjong.tiles", { n: l.places.length })} · {t(l.level)}
        </span>
        {#if l.width > l.height * 1.5}
          <span class="hidden text-xs text-amber-100/75 max-sm:portrait:block"
            >{t("mahjong.wide")}</span
          >
        {/if}
        <span class="text-xs font-semibold text-amber-200 tabular-nums">
          {best === null ? t("mahjong.noBest") : t("mahjong.best", { time: clock(best) })}
        </span>
      </button>
    </li>
  {/each}
</ul>
