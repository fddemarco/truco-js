<script lang="ts">
  import type { Marker } from "$lib/api/client";
  import { avatarPortrait, type Character } from "$lib/avatar/avatar";
  import MarkerBadge from "$lib/components/MarkerBadge.svelte";

  /** One place at a table being set up: who sits there, in their team's colour. */
  interface Props {
    /** Null: a game without teams. */
    team: 0 | 1 | null;
    name: string;
    hint: string;
    character: Character;
    marker?: Marker | null;
    onclick: () => void;
  }
  let { team, name, hint, character, marker = null, onclick }: Props = $props();
</script>

<button
  type="button"
  class="flex min-h-18 w-full min-w-0 items-center gap-2 rounded-2xl border p-2 text-left transition sm:min-h-24 sm:gap-3 sm:p-4 {team ===
  null
    ? 'border-amber-100/15 bg-black/35 hover:border-amber-300/60'
    : team
      ? 'border-rose-400/40 bg-rose-400/20 hover:border-rose-300'
      : 'border-[#818cf8]/40 bg-[#818cf8]/20 hover:border-[#a5b4fc]'}"
  aria-haspopup="dialog"
  {onclick}
>
  <span class="relative shrink-0">
    <img
      src={avatarPortrait(character)}
      alt=""
      class="h-11 w-11 rounded-full bg-black/35 object-cover sm:h-16 sm:w-16"
    />
    <MarkerBadge {marker} />
  </span>
  <span class="min-w-0">
    <span class="block truncate leading-tight font-bold text-amber-50 sm:text-lg">{name}</span>
    <span class="line-clamp-2 text-sm leading-tight text-amber-100/75">{hint}</span>
  </span>
</button>
