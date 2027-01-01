<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { NUMBERS } from "./rules";
  import { boxLabel, boxName } from "./text";
  import type { Box, GeneralaSeatView } from "./types";

  // One player's sheet as a block of buttons, for a phone held upright: the six numbers in two rows, and
  // the games under them.
  let {
    boxes,
    sheet,
    worth,
    chosen,
    hint = null,
    onChoose,
  }: {
    boxes: readonly Box[];
    sheet: GeneralaSeatView["sheet"];
    /** What the dice are worth in the open boxes; empty when there is nothing to choose. */
    worth: Partial<Record<Box, number>>;
    chosen: Box | null;
    hint?: Box | null;
    onChoose?: (box: Box) => void;
  } = $props();

  const numbers = $derived(boxes.filter((b) => NUMBERS.includes(b)));
  // Two rows of three, so that a finger hits the one it means.
  const rows = $derived([
    numbers.slice(0, 3),
    numbers.slice(3),
    boxes.filter((b) => !NUMBERS.includes(b)),
  ]);
</script>

<div class="boxes" data-testid="boxes">
  {#each rows as row, i (i)}
    <div class="row" style="--n: {row.length}">
      {#each row as box (box)}
        {@const written = sheet[box]}
        {@const value = worth[box]}
        <button
          type="button"
          class="box"
          class:written={written !== undefined}
          class:good={!!value}
          class:hint={hint === box}
          disabled={!onChoose || value === undefined}
          aria-pressed={chosen === box}
          aria-label={written !== undefined
            ? t("generala.written", { box: boxName(box), n: written })
            : t("generala.choose", { box: boxName(box), n: value ?? 0 })}
          onclick={() => onChoose?.(box)}
        >
          <span class="name">{boxLabel(box)}</span>
          <b>{written !== undefined ? written || "✗" : (value ?? "")}</b>
        </button>
      {/each}
    </div>
  {/each}
</div>

<style>
  .boxes {
    display: grid;
    gap: 0.25rem;
    width: 100%;
  }
  .row {
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    gap: 0.25rem;
  }
  .box {
    display: grid;
    align-content: center;
    justify-items: center;
    min-height: 2.75rem;
    border-radius: 0.55rem;
    background: var(--table-tool);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--table-ink) 18%, transparent);
    line-height: 1.15;
  }
  .name {
    max-width: 100%;
    overflow: hidden;
    font-size: 0.72rem;
    font-weight: 600;
    color: color-mix(in srgb, var(--table-ink) 75%, transparent);
  }
  .row:not(:last-child) .name {
    font-size: 0.85rem;
  }
  b {
    min-height: 1.2rem;
    font-size: 1rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    color: color-mix(in srgb, var(--table-ink) 50%, transparent);
  }
  .good b {
    color: #bbf7d0;
  }
  .good {
    box-shadow: inset 0 0 0 1px rgb(187 247 208 / 0.5);
  }
  .written {
    background: rgb(12 7 3 / 0.75);
    box-shadow: none;
  }
  .written b {
    color: #fef3c7;
  }
  .box.hint {
    box-shadow: inset 0 0 0 2px #34d399;
  }
  .box[aria-pressed="true"] {
    background: #fbbf24;
  }
  .box[aria-pressed="true"] > * {
    color: #2b1602;
  }
  .box:focus-visible {
    outline: 2px solid #fde68a;
  }
</style>
