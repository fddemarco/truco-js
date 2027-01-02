<script lang="ts">
  import { nameOf, CHARACTER_NAMES } from "$lib/avatar/names";
  import { avatarSrc, countryOf, type Character } from "$lib/avatar/avatar";
  import Flag from "$lib/avatar/Flag.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import type { Rival } from "./tiers";

  // The player and a rival face to face, and how many matches each has when they play several.
  let {
    me,
    rival,
    won = null,
    flags = false,
  }: {
    me: { name: string; character: Character };
    rival: Rival;
    won?: [number, number] | null;
    /** Whether it says where each is from. */
    flags?: boolean;
  } = $props();
</script>

<div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
  {#each [me, null, rival] as who, i (i)}
    {#if who}
      <div class="min-w-0">
        <img
          src={avatarSrc(who.character)}
          alt=""
          class="mx-auto h-18 w-18 rounded-full bg-amber-950 object-cover ring-4 {i
            ? 'ring-rose-300/70'
            : 'ring-indigo-300/70'} sm:h-28 sm:w-28"
        />
        <p
          class="mt-2 flex flex-wrap items-center justify-center gap-x-1.5 text-lg font-bold text-amber-50"
        >
          <span class="max-w-full truncate">{nameOf(who)}</span>{#if flags}<Flag
              country={who === rival ? countryOf(rival.character) : "ar"}
            />{/if}
        </p>
        {#if who === rival && rival.flower}
          <p class="text-sm font-semibold text-amber-100">{rival.flower[i18n.locale]}</p>
        {/if}
      </div>
    {:else if won}
      <p class="text-3xl font-black text-amber-200 tabular-nums">
        <span aria-hidden="true">{won[0]} – {won[1]}</span>
        <span class="sr-only"
          >{t("truco.story.score", {
            name: me.name,
            mine: won[0],
            rival: CHARACTER_NAMES[rival.character],
            theirs: won[1],
          })}</span
        >
      </p>
    {:else}
      <p class="text-2xl font-black text-amber-200" aria-hidden="true">vs</p>
    {/if}
  {/each}
</div>
