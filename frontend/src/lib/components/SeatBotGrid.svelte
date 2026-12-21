<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import type { BotChoiceGroup } from "$lib/table/roster";
  import BotGrid, { type BotGroup } from "./BotGrid.svelte";

  // Every rated bot a card game's seat can have, by Elo in tier groups: the server's levels and
  // the bots this browser plays (their Elo from the lab's round robin, `pnpm games-lab`).
  let {
    groups,
    value,
    onPick,
  }: { groups: BotChoiceGroup[]; value: string; onPick: (value: string) => void } = $props();

  const grid = $derived<BotGroup[]>(
    groups.map((g) => ({
      title: t(`play.tierTitle.${g.tier}`),
      tone: g.tier,
      bots: g.bots.map((b) => ({
        value: b.value,
        name: b.name,
        elo: b.elo,
        sub: t(b.browser ? "table.botBrowser" : "table.botServer"),
      })),
    })),
  );
</script>

<p class="mb-3 text-sm text-amber-100/70">{t("table.botsIntro")}</p>
<BotGrid groups={grid} {value} {onPick} />
