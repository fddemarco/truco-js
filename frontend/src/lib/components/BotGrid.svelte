<script lang="ts" module>
  import type { Marker } from "$lib/api/client";

  export type BotCard = {
    value: string;
    name: string;
    sub?: string;
    elo?: number;
    marker?: Marker | null;
    /** What opens it, while it can't be played yet. */
    locked?: string;
  };
  export type BotGroup = {
    title: string;
    tone: "champion" | "high" | "medium" | "low" | "plain";
    bots: BotCard[];
  };
</script>

<script lang="ts">
  import { shownElo } from "$lib/elo";
  import { t } from "$lib/i18n.svelte";
  import Icon from "./Icon.svelte";
  import MarkerBadge from "./MarkerBadge.svelte";

  // Bots to pick from, as a grid of cards ordered by Elo, in groups by title (strongest group
  // first). A card shows the bot's picture (with its marker), its name, what kind it is and,
  // when rated, its Elo.
  let {
    groups,
    value,
    onPick,
  }: { groups: BotGroup[]; value: string; onPick: (value: string) => void } = $props();

  const TONES = {
    champion: "from-fuchsia-300 to-purple-700",
    high: "from-amber-300 to-amber-600",
    medium: "from-sky-300 to-sky-600",
    low: "from-emerald-300 to-emerald-600",
    plain: "from-stone-300 to-stone-500",
  };
</script>

<div class="space-y-6">
  {#each groups.filter((g) => g.bots.length) as g (g.title)}
    <section>
      <h3 class="mb-2 text-sm font-bold tracking-wider text-amber-100/80 uppercase">{g.title}</h3>
      <ul class="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {#each g.bots as b (b.value)}
          {@const chosen = b.value === value}
          <li>
            <button
              type="button"
              class="flex h-full w-full flex-col items-center gap-1 rounded-xl border-2 p-3 text-center transition enabled:hover:border-amber-300/60 disabled:opacity-60 {chosen
                ? 'border-amber-400 bg-amber-400/15'
                : 'border-amber-100/15 bg-black/20'}"
              aria-pressed={chosen}
              aria-label={[b.name, b.locked ?? shownElo(b.elo)].filter(Boolean).join(" · ")}
              disabled={!!b.locked}
              data-value={b.value}
              onclick={() => onPick(b.value)}
            >
              <span class="relative">
                <span
                  class="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-b {TONES[
                    g.tone
                  ]} shadow-inner"
                >
                  <img src="/ui/bot.svg" alt="" class="h-10 w-10" />
                </span>
                <MarkerBadge marker={b.marker} />
              </span>
              <span class="leading-tight font-bold text-amber-50">{b.name}</span>
              {#if b.sub}<span class="text-xs leading-tight text-amber-100/60">{b.sub}</span>{/if}
              {#if b.locked}
                <span class="mt-auto flex items-center gap-1 text-xs leading-tight text-amber-200"
                  ><Icon name="lock" class="h-3.5 w-3.5 shrink-0" />{b.locked}</span
                >
              {:else if b.elo}
                <span
                  class="mt-auto rounded-full bg-black/30 px-2 py-0.5 text-xs font-semibold text-amber-200 tabular-nums"
                  >{t("play.elo", { elo: shownElo(b.elo) })}</span
                >
              {/if}
            </button>
          </li>
        {/each}
      </ul>
    </section>
  {/each}
</div>
