<script lang="ts">
  import { t } from "$lib/i18n.svelte";

  // Where a player across is looking (interactive): one dot per player on the viewer's side,
  // left to right as the viewer sees them, in team colours, the one they look at ringed in
  // green. Señas are only seen face to face (14.4), so this tells who can see whose.
  let {
    seats,
    target,
    me,
    name,
    targetName,
  }: {
    seats: { seat: number; team: number }[];
    target: number;
    /** The viewer's seat, if they play. */
    me: number | null;
    name: string;
    targetName: string;
  } = $props();

  const label = $derived(
    target === me
      ? t("game.lookingAtMe", { name })
      : t("game.lookingAt", { name, target: targetName }),
  );
</script>

<div
  class="flex items-center gap-1.5 rounded-full bg-black/45 px-2 py-1"
  role="img"
  aria-label={label}
  title={label}
  data-testid="gaze"
  data-target={target}
>
  {#each seats as s (s.seat)}
    <span
      class="h-2 w-2 rounded-full {s.team ? 'bg-rose-400' : 'bg-indigo-400'} {s.seat === target
        ? 'ring-2 ring-emerald-400 ring-offset-1 ring-offset-black/60'
        : 'opacity-70'}"
      data-seat={s.seat}
    ></span>
  {/each}
</div>
