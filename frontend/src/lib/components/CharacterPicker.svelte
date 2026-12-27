<script lang="ts">
  import {
    avatarPortrait,
    CHARACTER_NAMES,
    CHARACTERS,
    clothesOf,
    countryOf,
    wearerOf,
    type Character,
  } from "$lib/avatar/avatar";
  import Flag from "$lib/avatar/Flag.svelte";
  import { STORY_CHARACTERS } from "$lib/avatar/storyCast";
  import { flags } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
  import { clothesName } from "$lib/story/clothes";
  import { prizeOf, SECRET } from "$lib/story/prizes";
  import { isWon } from "$lib/story/story.svelte";

  import Icon from "./Icon.svelte";

  // The avatars to choose from, the clothes of the one chosen, and the avatars still to be won in
  // the story, which say how when they are tapped.
  interface Props {
    value: Character | null;
    onChange: (character: Character | null) => void;
    /** Offer "any": the table gives the bot whichever character is free. */
    allowAny?: boolean;
    /** Characters already taken by other seats: shown, but not selectable. */
    taken?: Character[];
  }

  let { value, onChange, allowAny = false, taken = [] }: Props = $props();

  const wearer = $derived(value && wearerOf(value));
  const story = STORY_CHARACTERS.filter((c) => c === wearerOf(c));
  // One already in use stays wherever the story is off.
  const mine = $derived([
    ...CHARACTERS,
    ...story.filter((c) => c === wearer || (flags.story && isWon(c))),
  ]);
  // The end of the story isn't told here: its avatar is a question mark, and isn't among Roca's clothes.
  const hidden = (c: Character) => c === SECRET && c !== value && !isWon(c);
  const toWin = $derived(
    flags.story ? [...story.filter((c) => !mine.includes(c)), ...[SECRET].filter(hidden)] : [],
  );
  const clothes = $derived(
    wearer && flags.story ? clothesOf(wearer).filter((c) => !hidden(c)) : [],
  );
  const isTaken = (c: Character) => taken.includes(c) && value !== c;

  /** The locked one tapped last. */
  let asked = $state<Character | null>(null);
  const prize = $derived(asked && prizeOf(asked));

  function choose(c: Character) {
    const open = isWon(c) || c === value;
    asked = open ? null : c;
    if (open) onChange(c);
  }
</script>

{#snippet tile(c: Character, face: Character, selected: boolean, label: string, flag = false)}
  {@const locked = !isWon(c) && !selected}
  <button
    type="button"
    class="relative flex min-w-0 flex-col items-center gap-1 rounded-xl border-2 p-1.5 text-xs font-semibold transition {selected
      ? 'border-amber-400 bg-amber-400/15 shadow-md'
      : 'border-transparent hover:border-slate-300'} disabled:opacity-30"
    aria-pressed={selected}
    disabled={isTaken(c)}
    onclick={() => choose(c)}
  >
    {#if locked && hidden(c)}
      <span
        aria-hidden="true"
        class="grid h-20 w-full place-items-center rounded-lg bg-black/25 text-4xl font-black text-amber-200/70"
        >?</span
      >
    {:else}
      <img
        src={avatarPortrait(face)}
        alt=""
        width="96"
        height="96"
        loading="lazy"
        class="h-20 w-full rounded-lg bg-slate-100 object-contain {locked
          ? 'opacity-50 grayscale'
          : ''}"
      />
    {/if}
    <span class="-mx-1 max-w-[calc(100%+0.5rem)] truncate text-[0.6875rem] sm:text-xs">{label}</span
    >
    {#if locked}
      <span class="absolute top-2 left-2.5 rounded-full bg-black/60 p-1 text-amber-200">
        <Icon name="lock" class="h-3.5 w-3.5" /><span class="sr-only">{t("profile.locked")}</span>
      </span>
    {/if}
    {#if flag}
      <span class="absolute top-2 right-2.5 text-base leading-none"
        ><Flag country={countryOf(c)} /></span
      >
    {/if}
  </button>
{/snippet}

{#snippet how()}
  {#if asked === SECRET}{t("profile.secret")}{/if}
  {#if asked && prize}{t(prize.champion ? "profile.winSeries" : "profile.winLeague", {
      name: CHARACTER_NAMES[asked],
      league: t(`truco.story.${prize.tier}`),
    })}{/if}
{/snippet}

<div class="space-y-3">
  <div
    class="grid grid-cols-4 gap-2 sm:grid-cols-5"
    role="group"
    aria-label={t("profile.character")}
  >
    {#each mine as c (c)}
      {@const selected = wearer === c}
      {@render tile(c, selected && value ? value : c, selected, CHARACTER_NAMES[c], true)}
    {/each}
    {#if allowAny}
      <button
        type="button"
        class="col-span-4 rounded-xl border-2 p-2 text-xs font-semibold sm:col-span-5 {value ===
        null
          ? 'border-amber-400 bg-amber-400/15'
          : 'border-transparent hover:border-slate-300'}"
        aria-pressed={value === null}
        onclick={() => onChange(null)}
      >
        {t("profile.anyCharacter")}
      </button>
    {/if}
  </div>
  {#if wearer && clothes.length}
    <div class="space-y-1">
      <p class="font-semibold">{t("profile.clothes", { name: CHARACTER_NAMES[wearer] })}</p>
      <p role="status" class="text-sm empty:hidden">
        {#if asked && clothes.some((c) => c === asked)}{@render how()}{/if}
      </p>
      <div
        class="grid grid-cols-4 gap-2 sm:grid-cols-6"
        role="group"
        aria-label={t("profile.clothesGroup")}
      >
        {#each [wearer, ...clothes] as c (c)}
          {@render tile(c, c, value === c, clothesName(c) ?? t("profile.ownClothes"))}
        {/each}
      </div>
    </div>
  {/if}
  {#if toWin.length}
    <div class="space-y-1">
      <p class="font-semibold">{t("profile.toWin")}</p>
      <p role="status" class="min-h-10 text-sm">
        {#if asked && toWin.some((c) => c === asked)}{@render how()}{:else}{t(
            "profile.toWinHint",
          )}{/if}
      </p>
      <div
        class="grid grid-cols-4 gap-2 sm:grid-cols-5"
        role="group"
        aria-label={t("profile.toWin")}
      >
        {#each toWin as c (c)}
          {@render tile(c, c, false, hidden(c) ? "???" : CHARACTER_NAMES[c], !hidden(c))}
        {/each}
      </div>
    </div>
  {/if}
</div>
