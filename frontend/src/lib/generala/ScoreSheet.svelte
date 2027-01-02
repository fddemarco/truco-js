<script lang="ts">
  import Avatar from "$lib/components/Avatar.svelte";
  import { t } from "$lib/i18n.svelte";
  import { boxLabel, boxName } from "./text";
  import type { Box, GeneralaView } from "./types";

  // The sheet: a column per player and a row per box, as on paper. The open boxes of whoever is
  // playing say what the dice are worth there; this device's own can be chosen.
  let {
    view,
    turn,
    chosen = null,
    fresh = null,
    hint = null,
    onChoose,
  }: {
    /** `worth` is empty while the dice roll. */
    view: Pick<GeneralaView, "seats" | "boxes" | "worth" | "me" | "winners">;
    turn: number | null;
    chosen?: Box | null;
    /** The box just written. */
    fresh?: { seat: number; box: Box } | null;
    hint?: Box | null;
    /** Given only while a box can be chosen. */
    onChoose?: (box: Box) => void;
  } = $props();

  const many = $derived(view.seats.length > 3);
</script>

<table class="score_sheet" class:many data-testid="score_sheet">
  <thead>
    <tr>
      <td></td>
      {#each view.seats as s (s.seat)}
        <th
          scope="col"
          class:on={turn === s.seat}
          class:me={view.me === s.seat}
          aria-current={turn === s.seat ? "true" : undefined}
        >
          <Avatar character={s.character} label={s.name} class="mx-auto {many ? 'w-6' : 'w-8'}" />
          <span class="block truncate">{s.name}</span>
        </th>
      {/each}
    </tr>
  </thead>
  <tbody>
    {#each view.boxes as box (box)}
      <tr class:rule={box === "straight"}>
        <th scope="row">{many ? boxLabel(box).slice(0, 8) : boxLabel(box)}</th>
        {#each view.seats as s (s.seat)}
          {@const written = s.sheet[box]}
          {@const worth = turn === s.seat && written === undefined ? view.worth?.[box] : undefined}
          <td
            class:on={turn === s.seat}
            class:me={view.me === s.seat}
            class:fresh={fresh?.seat === s.seat && fresh.box === box}
            data-testid="cell-{s.seat}-{box}"
          >
            {#if written !== undefined}
              <span class:crossed={!written}>{written || "✗"}</span>
            {:else if worth !== undefined && s.seat === view.me && onChoose}
              <button
                type="button"
                class="worth"
                class:nothing={!worth}
                class:hint={hint === box}
                aria-pressed={chosen === box}
                aria-label={t("generala.choose", { box: boxName(box), n: worth })}
                onclick={() => onChoose(box)}>{worth}</button
              >
            {:else if worth}
              <span class="maybe">{worth}</span>
            {/if}
          </td>
        {/each}
      </tr>
    {/each}
  </tbody>
  <tfoot>
    <tr>
      <th scope="row">{t("generala.total")}</th>
      {#each view.seats as s (s.seat)}
        <td class:on={turn === s.seat} class:me={view.me === s.seat} data-testid="total-{s.seat}"
          >{s.total}</td
        >
      {/each}
    </tr>
  </tfoot>
</table>

<style>
  .score_sheet {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    font-size: 0.9rem;
    font-variant-numeric: tabular-nums;
    text-align: center;
  }
  .score_sheet th[scope="row"],
  thead td {
    width: 5.6rem;
    padding-inline: 0.4rem;
    text-align: left;
    font-weight: 600;
    color: color-mix(in srgb, var(--table-ink) 85%, transparent);
  }
  .many th[scope="row"],
  .many thead td {
    width: 4.6rem;
  }
  thead th {
    padding: 0.35rem 0.15rem;
    font-size: 0.7rem;
    font-weight: 600;
  }
  tbody td,
  tbody th {
    height: var(--row, 2.1rem);
    padding: 0;
    border-top: 1px solid color-mix(in srgb, var(--table-ink) 12%, transparent);
  }
  .rule > * {
    border-top: 2px solid color-mix(in srgb, var(--table-ink) 35%, transparent) !important;
  }
  .me {
    background: rgb(251 191 36 / 0.08);
  }
  .on {
    background: rgb(251 191 36 / 0.18);
  }
  .crossed {
    color: rgb(253 164 175 / 0.8);
  }
  .maybe {
    color: color-mix(in srgb, var(--table-ink) 45%, transparent);
  }
  .fresh {
    animation: fresh 1.4s ease-out;
    font-weight: 800;
  }
  @keyframes fresh {
    from {
      background: #fbbf24;
      color: #2b1602;
    }
  }
  .worth {
    width: 100%;
    height: 100%;
    min-height: var(--row, 2.1rem);
    border-radius: 0.35rem;
    font-weight: 800;
    color: #bbf7d0;
    box-shadow: inset 0 0 0 1px rgb(187 247 208 / 0.45);
  }
  .worth.nothing {
    font-weight: 500;
    color: color-mix(in srgb, var(--table-ink) 45%, transparent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--table-ink) 15%, transparent);
  }
  .worth:hover {
    background: rgb(255 255 255 / 0.12);
  }
  .worth.hint {
    box-shadow: inset 0 0 0 2px #34d399;
  }
  .worth[aria-pressed="true"] {
    background: #fbbf24;
    color: #2b1602;
  }
  tfoot > tr > * {
    height: 2.4rem;
    border-top: 2px solid color-mix(in srgb, var(--table-ink) 35%, transparent);
    font-size: 1.1rem;
    font-weight: 900;
  }
  .many tfoot td {
    font-size: 0.95rem;
  }
  tfoot th[scope="row"] {
    font-size: 0.9rem;
  }
</style>
