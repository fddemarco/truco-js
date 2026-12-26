<script lang="ts">
  import type { RoomSeat } from "$lib/api/client";
  import { avatarPortrait } from "$lib/avatar/avatar";
  import MarkerBadge from "$lib/components/MarkerBadge.svelte";
  import { t } from "$lib/i18n.svelte";

  /**
   * One place of a room, in its team's colour: the person or bot in it, or nobody yet. For the
   * host it is a button (and, with a mouse, can be dragged onto another place).
   */
  interface Props {
    /** Null: a game without teams. */
    team: 0 | 1 | null;
    who: RoomSeat | null;
    hint: string;
    /** Picked to be moved. */
    selected?: boolean;
    /** Someone else is picked: a tap brings them here. */
    target?: boolean;
    onclick?: () => void;
    /** A member dropped here. */
    onDrop?: (member: string) => void;
  }
  let { team, who, hint, selected = false, target = false, onclick, onDrop }: Props = $props();

  const TEAM = [
    { fill: "bg-[#818cf8]/20", edge: "border-[#818cf8]/40" },
    { fill: "bg-rose-400/20", edge: "border-rose-400/40" },
  ];
  const own = $derived(
    team === null ? { fill: "bg-black/35", edge: "border-amber-100/15" } : TEAM[team],
  );
  const colour = $derived(
    selected
      ? "border-2 border-amber-300 bg-amber-400/25"
      : who
        ? `border ${own.fill} ${target ? "border-amber-300" : own.edge}`
        : `border border-dashed bg-black/15 ${target ? "border-amber-300" : "border-amber-100/35"}`,
  );
  const cls =
    "flex min-h-18 w-full min-w-0 items-center gap-2 rounded-2xl p-2 text-left transition sm:min-h-24 sm:gap-3 sm:p-4";
</script>

{#snippet body()}
  {#if who}
    <span class="relative shrink-0">
      <img
        src={avatarPortrait(who.character)}
        alt=""
        draggable="false"
        class="h-11 w-11 rounded-full bg-black/35 object-cover sm:h-16 sm:w-16 {who.online
          ? ''
          : 'opacity-50 grayscale'}"
      />
      <MarkerBadge marker={who.marker} />
    </span>
  {:else}
    <span
      class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-dashed border-amber-100/40 text-2xl text-amber-100/70 sm:h-16 sm:w-16"
      aria-hidden="true">+</span
    >
  {/if}
  <span class="min-w-0">
    <span
      class="block truncate leading-tight font-bold sm:text-lg {who
        ? 'text-amber-50'
        : 'text-amber-100/75'}">{who ? who.name || t("setup.guest") : t("room.free")}</span
    >
    <span class="line-clamp-2 text-sm leading-tight text-amber-100/75">{hint}</span>
  </span>
{/snippet}

{#if onclick}
  <button
    type="button"
    class="{cls} {colour} hover:border-amber-300/70"
    aria-pressed={selected}
    draggable={who ? "true" : undefined}
    ondragstart={(e) => who && e.dataTransfer?.setData("text/plain", who.id)}
    ondragover={(e) => onDrop && e.preventDefault()}
    ondrop={(e) => {
      e.preventDefault();
      const member = e.dataTransfer?.getData("text/plain");
      if (member && member !== who?.id) onDrop?.(member);
    }}
    {onclick}>{@render body()}</button
  >
{:else}
  <div class="{cls} {colour}">{@render body()}</div>
{/if}
