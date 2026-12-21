<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { levelChoice, parseChoice, type BotChoiceGroup } from "$lib/table/roster";

  // A bot seat on a card game's setup page: the server's levels at a tap, and "more bots",
  // which opens the grid of every rated bot (SeatBotGrid), the browser bots among them. A
  // browser bot picked there shows as the chosen one.
  let {
    value,
    levels,
    groups,
    label,
    onPick,
    onMore,
  }: {
    value: string;
    levels: readonly string[];
    groups: BotChoiceGroup[];
    label: (name: string) => string;
    onPick: (value: string) => void;
    onMore: () => void;
  } = $props();

  const chosen = $derived(groups.flatMap((g) => g.bots).find((b) => b.value === value));
  const browser = $derived("bot" in parseChoice(value));
</script>

<div class="flex flex-wrap gap-1">
  {#each levels as level (level)}
    {@const v = levelChoice(level)}
    <button
      type="button"
      class="btn min-h-9 {value === v ? 'btn-primary' : ''}"
      aria-pressed={value === v}
      onclick={() => onPick(v)}>{label(level)}</button
    >
  {/each}
  {#if browser}
    <button type="button" class="btn btn-primary min-h-9" aria-pressed="true" onclick={onMore}>
      {chosen?.name ?? label(value)}{#if chosen?.elo}<span class="ml-1 text-xs opacity-75"
          >{chosen.elo}</span
        >{/if}
    </button>
  {/if}
  <button type="button" class="btn min-h-9" onclick={onMore}>{t("table.moreBots")}</button>
</div>
