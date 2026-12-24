<script lang="ts">
  import { untrack } from "svelte";
  import { Tween } from "svelte/motion";
  import { cubicOut } from "svelte/easing";
  import type { GameView } from "$lib/api/client";
  import { status, tally } from "$lib/game";
  import HandKindIcon from "./HandKindIcon.svelte";
  import { t } from "$lib/i18n.svelte";
  import { off } from "$lib/view";
  import Avatar from "./Avatar.svelte";

  interface Props {
    view: GameView;
    /** The viewer's team, if they play. */
    myTeam: number | null;
    nameOf: (seat: number) => string;
  }

  let { view, myTeam, nameOf }: Props = $props();

  // Points scored show as a coloured "+N" by the score; then the number counts up to it.
  const DELTA_MS = 650;
  const tween = () => new Tween(0, { duration: 600, easing: cubicOut });
  const shown = [tween(), tween()];
  let gained = $state<{ id: number; points: number }[]>([
    { id: 0, points: 0 },
    { id: 0, points: 0 },
  ]);
  let last: number[] | null = null;
  $effect(() => {
    const score = [view.score[0], view.score[1]];
    untrack(() => {
      score.forEach((s, team) => {
        const before = last?.[team];
        if (before !== undefined && s > before) {
          gained[team] = { id: gained[team].id + 1, points: s - before };
          shown[team].set(s, { delay: DELTA_MS });
        } else shown[team].set(s, { duration: 0 });
      });
    });
    last = score;
  });

  const mano = $derived(status(view));

  // Five points make a square: four sides, then the diagonal. Same plain strokes for both
  // teams, drawn in that order as points come in.
  const SIDES = [
    "M2 2V16", // left
    "M2 2H16", // top
    "M16 2V16", // right
    "M2 16H16", // bottom
    "M2 16L16 2", // diagonal
  ];
  const TEAM = [
    {
      dot: "bg-indigo-400",
      ring: "ring-indigo-300",
      plus: "#a5b4fc",
    },
    {
      dot: "bg-rose-400",
      ring: "ring-rose-300",
      plus: "#fda4af",
    },
  ];
  const TRUCO_SHORT = ["", "T", "RT", "V4"];
  const MARK = { sung: "?", accepted: "✓", rejected: "✕" };
  const MARK_TONE = {
    none: "text-amber-100/35",
    sung: "text-amber-300 sung",
    accepted: "text-emerald-300",
    rejected: "text-red-300",
  };
</script>

{#snippet marker(
  kind: "envido" | "truco",
  label: string,
  state: "none" | "sung" | "accepted" | "rejected",
  detail: string,
)}
  <span
    class="inline-flex items-center gap-1 font-mono text-xs font-bold {MARK_TONE[state]}"
    title={detail}
    data-testid="marker-{kind}"
    data-state={state}
  >
    <span>{label}</span>
    <span class="inline-block w-3 text-center">{state === "none" ? "–" : MARK[state]}</span>
  </span>
{/snippet}

<div
  class="plaque flex w-full flex-col gap-2 rounded-2xl p-3 text-amber-50"
  data-testid="scoreboard"
>
  {#each [0, 1] as team (team)}
    {@const score = view.score[team]}
    {@const players = view.seats.filter((s) => s.team === team)}
    <div
      class="group relative rounded-xl px-2 py-1.5 {myTeam === team
        ? 'bg-white/10 ring-1 ring-amber-200/30'
        : ''}"
      role="group"
      aria-label={view.team_names[team]}
    >
      <div class="flex items-center gap-2">
        <span class="h-2.5 w-2.5 shrink-0 rounded-full {TEAM[team].dot}"></span>
        <p class="min-w-0 flex-1 truncate text-sm font-bold">{view.team_names[team]}</p>
        <!-- rondas won this mano, fighting-game style -->
        <span class="flex gap-1" aria-label={t("game.rondas")}>
          {#each mano.rondas as r, i (i)}
            <span
              class="h-2 w-2 rotate-45 {r === team
                ? TEAM[team].dot
                : r === 'parda'
                  ? 'bg-slate-300/80'
                  : 'border border-amber-100/30'}"
              data-ronda={r === null
                ? "open"
                : r === team
                  ? "won"
                  : r === "parda"
                    ? "parda"
                    : "lost"}
            ></span>
          {/each}
        </span>
        <span class="relative">
          <span
            class="points font-mono text-2xl font-black tabular-nums"
            data-team={team}
            data-testid="score-{team}">{Math.round(shown[team].current)}</span
          >
          {#key gained[team].id}
            {#if gained[team].points}
              <span
                class="gain pointer-events-none absolute -top-3 right-full mr-1 font-mono text-lg font-black"
                style="color: {TEAM[team].plus}"
                data-testid="gain-{team}">+{gained[team].points}</span
              >
            {/if}
          {/key}
        </span>
      </div>
      <div class="mt-1 flex items-center gap-1 pl-4" aria-hidden="true">
        {#each tally(score, view.target) as count, i (i)}
          {#if i > 0 && i === Math.ceil(view.malas_max / 5)}<span
              class="mx-0.5 h-5 w-px bg-amber-100/30"
            ></span>{/if}
          <svg
            viewBox="0 0 18 18"
            class="size-4.5 shrink-0 rounded-sm ring-1 ring-amber-100/10"
            data-testid="tally-{team}"
            data-count={count}
          >
            {#each SIDES.slice(0, count) as d, j (j)}
              <path
                {d}
                class="stroke stroke-amber-100"
                pathLength="1"
                fill="none"
                stroke-width="2"
                stroke-linecap="round"
                style="--d: {j * 60}ms"
              />
            {/each}
          </svg>
        {/each}
      </div>

      <!-- who plays for this team: under the team's row, inside the rail (the rail scrolls up
           and down, never sideways) -->
      <div
        class="pointer-events-none absolute inset-x-0 top-full z-40 mt-1 hidden rounded-xl bg-white p-2 text-slate-900 shadow-xl group-hover:block"
        role="tooltip"
      >
        {#each players as p (p.seat)}
          <div class="flex items-center gap-2 py-1 text-left text-sm">
            <span class="rounded-full ring-2 {TEAM[team].ring}">
              <Avatar character={p.character} label={p.name} class="w-9" />
            </span>
            <span class="font-semibold">{nameOf(p.seat)}</span>
            <span class="ml-auto text-xs text-slate-500">{t("game.number", { n: p.number })}</span>
          </div>
        {/each}
      </div>
    </div>
  {/each}

  <!-- the mano: which one, and how the envido and truco stand, in the middle of the plaque -->
  <div
    class="flex items-center justify-center gap-3 border-t border-amber-100/15 px-2 pt-2 text-[length:calc(var(--u)*0.65)]"
  >
    <!-- which mano, and whether it is a redonda or a duelo de pica-pica (an icon, named on hover) -->
    <span class="flex items-center gap-1.5 font-semibold text-amber-100/70" {...off(!view.started)}>
      {t("game.handNumber", { n: view.hand_number })}
      {#if view.hand_kind}
        <span
          class="flex items-center rounded-full px-1.5 py-0.5 {view.hand_kind === 'pica_pica'
            ? 'bg-amber-300/90 text-amber-950'
            : 'bg-amber-100/15 text-amber-50'}"
          data-testid="hand-kind"
          data-kind={view.hand_kind}><HandKindIcon kind={view.hand_kind} /></span
        >
      {/if}
    </span>
    <span class="flex gap-3">
      {@render marker(
        "envido",
        "E",
        mano.envido?.state ?? "none",
        mano.envido
          ? `${mano.envido.label}: ${t(`game.${mano.envido.state}`)}${"points" in mano.envido && mano.envido.points ? ` (${mano.envido.tanto != null ? `${mano.envido.tanto}, ` : ""}+${mano.envido.points})` : ""}`
          : "Envido",
      )}
      {@render marker(
        "truco",
        TRUCO_SHORT[view.truco_level] || "T",
        mano.truco?.state ?? "none",
        mano.truco ? `${mano.truco.label}: ${t(`game.${mano.truco.state}`)}` : "Truco",
      )}
    </span>
  </div>
</div>

<style>
  /* Dark wood and brass, see-through so the room shows behind it. */
  .plaque {
    /* Everything in it is a multiple of --u: 1rem, or more where the floor beside the table has
       room (--score-unit, from GameTable). Tailwind's own sizes follow through its variables. */
    --u: var(--score-unit, 1rem);
    --spacing: calc(var(--u) * 0.25);
    --text-xs: calc(var(--u) * 0.75);
    --text-sm: calc(var(--u) * 0.875);
    --text-lg: calc(var(--u) * 1.125);
    --text-2xl: calc(var(--u) * 1.5);
    background: linear-gradient(
      160deg,
      color-mix(in srgb, var(--table-glass) 62%, transparent),
      color-mix(in srgb, var(--table-well) 55%, transparent)
    );
    border: 1px solid rgb(234 179 8 / 0.3);
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.35);
    backdrop-filter: blur(3px);
  }
  /* each stroke draws itself in */
  .stroke {
    stroke-dasharray: 1;
    animation: draw 0.4s ease-out var(--d) both;
  }
  @keyframes draw {
    from {
      stroke-dashoffset: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  .gain {
    text-shadow: 0 1px 6px rgb(0 0 0 / 0.6);
    animation: gain 1.4s ease-out both;
  }
  @keyframes gain {
    0% {
      opacity: 0;
      transform: translateY(8px) scale(0.6);
    }
    15%,
    60% {
      opacity: 1;
      transform: translateY(0) scale(1.15);
    }
    100% {
      opacity: 0;
      transform: translateY(-10px) scale(1);
    }
  }
  .sung {
    animation: blink 1s ease-in-out infinite;
  }
  @keyframes blink {
    50% {
      opacity: 0.4;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .stroke,
    .gain,
    .sung {
      animation: none !important;
    }
  }
</style>
