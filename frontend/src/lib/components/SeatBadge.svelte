<script lang="ts">
  import type { SeatView } from "$lib/api/client";
  import type { BodySpot, Sena } from "$lib/avatar/avatar";
  import { t } from "$lib/i18n.svelte";
  import { off } from "$lib/view";
  import Avatar from "./Avatar.svelte";
  import MarkerBadge from "./MarkerBadge.svelte";

  interface Props {
    seat: SeatView;
    /** This player's name. */
    label: string;
    /** focus: face to face (or the viewer). dim: anyone else, smaller and see-through. */
    look: "focus" | "dim";
    size: "lg" | "md" | "sm";
    /** The viewer's team: a thicker ring. */
    mine: boolean;
    role?: "mano" | "pie" | null;
    /** A pie of the viewer's team (lighter silver) or of the rivals' (darker gray). */
    ownPie?: boolean;
    turn?: boolean;
    acting?: boolean;
    sena?: { sena: Sena; spot: BodySpot };
    /** They have a seña for the viewer, who has to look at them to see it. */
    waiting?: boolean;
    onclick?: () => void;
  }

  let {
    seat,
    label,
    look,
    size,
    mine,
    role = null,
    ownPie = false,
    turn = false,
    acting = false,
    sena,
    waiting = false,
    onclick,
  }: Props = $props();

  // The face's width: the table sets --seat-lg/md/sm from its room (else 7, 5 and 4 rem).
  const SIZES = {
    lg: "w-[var(--seat-lg,7rem)]",
    md: "w-[var(--seat-md,5rem)]",
    sm: "w-[var(--seat-sm,4rem)]",
  };
  // Team colors: indigo for team 0, rose for team 1 (as on the scoreboard).
  const RING = ["ring-indigo-400", "ring-rose-400"];
  const out = $derived(seat.in_play && !seat.active);
</script>

{#snippet icon(kind: "mano" | "pie")}
  <span
    class="absolute -right-1 -bottom-1 z-10 flex size-[clamp(1.25rem,32%,1.75rem)] items-center justify-center rounded-full bg-gradient-to-br shadow ring-1 {kind ===
      'pie' && !ownPie
      ? 'from-slate-400 to-slate-600 text-slate-100 ring-slate-300/60'
      : kind === 'pie'
        ? 'from-white to-slate-200 text-slate-600 ring-white/80'
        : 'from-slate-100 to-slate-400 text-slate-700 ring-white/70'}"
    title={t(kind === "mano" ? "game.roleMano" : "game.rolePie")}
    data-testid="role-{kind}"
    data-own={kind === "pie" ? ownPie : undefined}
  >
    {#if kind === "mano"}
      <svg
        viewBox="0 0 24 24"
        class="size-[60%]"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M18 11V6a2 2 0 0 0-4 0" />
        <path d="M14 10V4a2 2 0 0 0-4 0v2" />
        <path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
        <path
          d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"
        />
      </svg>
    {:else}
      <svg viewBox="0 0 24 24" class="size-[60%]" fill="currentColor" aria-hidden="true">
        <path
          d="M9.5 22c-2.6 0-3.8-2.1-3.6-4.6.2-2.6 1.5-4.4 1.6-6.6.1-1.9 1.2-3.3 3-3.3 2.1 0 3.2 1.7 3 4.1-.2 2.5-1.3 4.6-1.3 6.8 0 2.2-.4 3.6-2.7 3.6z"
        />
        <circle cx="8" cy="4.6" r="1.6" />
        <circle cx="11.2" cy="3.6" r="1.3" />
        <circle cx="13.8" cy="4.4" r="1.1" />
        <circle cx="15.6" cy="6" r="0.9" />
        <circle cx="16.6" cy="8" r="0.8" />
      </svg>
    {/if}
  </span>
{/snippet}

<div
  class="seat relative flex flex-col items-center gap-0.5 transition duration-300"
  data-look={look}
  data-testid="badge-{seat.seat}"
>
  <button
    type="button"
    class="relative rounded-full p-1 ring-offset-2 ring-offset-transparent {RING[seat.team]} {mine
      ? 'ring-4'
      : 'ring-2'} {role === 'mano'
      ? 'outline-double outline-4 outline-offset-2 outline-slate-300'
      : role === 'pie'
        ? `outline-dashed outline-2 outline-offset-4 ${ownPie ? 'outline-slate-100' : 'outline-slate-500'}`
        : ''} {acting ? 'acting' : turn ? 'turn' : ''} {out ? 'opacity-40 grayscale' : ''}"
    aria-label={label}
    title="{label} · {t('game.number', { n: seat.number })}"
    {onclick}
    disabled={!onclick}
  >
    <div
      class="face overflow-hidden rounded-full bg-gradient-to-b from-slate-200/90 to-slate-400/80"
    >
      <Avatar
        character={seat.character}
        {label}
        sena={sena?.sena}
        spot={sena?.spot}
        class={SIZES[size]}
      />
    </div>
    {#if role}{@render icon(role)}{/if}
    <!-- A bot's marker on top of its face, top left (the mano / pie icon is elsewhere). -->
    <!-- A seña waiting, top right: an eye, until the viewer looks. -->
    <span
      class="waiting pointer-events-none absolute -top-1 -right-1 z-10 flex size-[clamp(1.25rem,34%,1.9rem)] items-center justify-center rounded-full bg-amber-400 text-amber-950 shadow ring-2 ring-white/80"
      role="img"
      aria-label={t("game.senaWaiting", { name: label })}
      data-testid="sena-waiting-{seat.seat}"
      {...off(!waiting)}
    >
      <svg viewBox="0 0 24 24" class="size-[70%]" aria-hidden="true">
        <path
          d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
        />
        <circle cx="12" cy="12" r="3.2" fill="currentColor" />
      </svg>
    </span>
    <MarkerBadge marker={seat.marker} class="-top-1 -left-1 size-[34%]" />
  </button>
  <div
    class="flex max-w-36 items-center gap-1 truncate rounded-full bg-slate-950/70 px-2 py-0.5 text-xs font-semibold text-white shadow"
  >
    <span class="h-2 w-2 shrink-0 rounded-full {seat.team ? 'bg-rose-400' : 'bg-indigo-400'}"
    ></span>
    <span class="truncate">{label}</span>
    {#if out}<span class="text-red-300">· {t("game.toMazo")}</span>{/if}
  </div>
</div>

<style>
  .seat[data-look="dim"] {
    transform: scale(0.88);
    opacity: 0.8;
  }
  .waiting {
    animation: waiting 1.4s ease-in-out infinite;
  }
  @keyframes waiting {
    50% {
      transform: scale(1.18);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .waiting {
      animation: none;
    }
  }
  .turn {
    box-shadow:
      0 0 0 3px #fbbf24,
      0 0 16px 4px rgba(251, 191, 36, 0.6);
  }
  .acting {
    box-shadow:
      0 0 0 4px #38bdf8,
      0 0 18px 4px rgba(56, 189, 248, 0.7);
  }
</style>
