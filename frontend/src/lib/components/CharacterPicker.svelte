<script lang="ts">
  import { isSkin, wearerOf, type Character } from "$lib/avatar/avatar";
  import { CHARACTER_NAMES } from "$lib/avatar/names";
  import { t } from "$lib/i18n.svelte";
  import { clothesName } from "$lib/story/clothes";
  import { prizeOf, SECRET } from "$lib/story/prizes";
  import { isHidden, isMine, isUntold, looksWith, mineWith, toWinWith } from "$lib/story/roster";
  import FaceTile from "./FaceTile.svelte";

  // The avatars to choose from, the clothes of the one chosen (of the shop's, only what was bought), and the avatars still to be won in
  // the story, which say how when they are tapped: for the first visit and for a table's seats.
  // The player's own, with the stories, is the profile ($lib/profile).
  interface Props {
    value: Character | null;
    onChange: (character: Character | null) => void;
    /** Offer "any": the table gives the bot whichever character is free. */
    allowAny?: boolean;
    /** Characters already taken by other seats: shown, but not selectable. */
    taken?: Character[];
    /** Leave out what is still to be won: on the first visit nobody knows of the story yet. */
    openOnly?: boolean;
  }

  let { value, onChange, allowAny = false, taken = [], openOnly = false }: Props = $props();

  const wearer = $derived(value && wearerOf(value));
  const mine = $derived(mineWith(value));
  const toWin = $derived(openOnly ? [] : toWinWith(value));
  const looks = $derived(
    wearer
      ? looksWith(wearer, value).filter((c) => isMine(c) || c === value || !(openOnly || isSkin(c)))
      : [],
  );
  const isTaken = (c: Character) => taken.includes(c) && value !== c;

  /** The locked one tapped last. */
  let asked = $state<Character | null>(null);
  const prize = $derived(asked && prizeOf(asked));

  function choose(c: Character) {
    const open = isMine(c) || c === value;
    asked = open ? null : c;
    if (open) onChange(c);
  }
</script>

{#snippet how()}
  {#if asked === SECRET}{t("profile.secret")}{/if}
  {#if prize}{t(prize.champion ? "profile.howSeries" : "profile.howLeague", {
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
      <FaceTile
        face={wearer === c && value ? value : c}
        label={CHARACTER_NAMES[c]}
        used={wearer === c}
        disabled={isTaken(c)}
        onclick={() => choose(c)}
      />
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
  {#if looks.length > 1}
    <div class="space-y-1">
      <p class="font-semibold">{t("profile.clothes")}</p>
      <p role="status" class="text-sm empty:hidden">
        {#if asked && looks.includes(asked)}{@render how()}{/if}
      </p>
      <div
        class="grid grid-cols-4 gap-2 sm:grid-cols-6"
        role="group"
        aria-label={t("profile.clothes")}
      >
        {#each looks as c (c)}
          {@const unknown = isUntold(c, value)}
          <FaceTile
            face={c}
            label={unknown ? "???" : (clothesName(c) ?? t("profile.ownClothes"))}
            untold={unknown}
            used={value === c}
            locked={!isMine(c)}
            disabled={isTaken(c)}
            onclick={() => choose(c)}
          />
        {/each}
      </div>
    </div>
  {/if}
  {#if toWin.length}
    <div class="space-y-1">
      <p class="font-semibold">{t("profile.toWin")}</p>
      <p role="status" class="min-h-10 text-sm">
        {#if asked && toWin.includes(asked)}{@render how()}{:else}{t("profile.toWinHint")}{/if}
      </p>
      <div
        class="grid grid-cols-4 gap-2 sm:grid-cols-5"
        role="group"
        aria-label={t("profile.toWin")}
      >
        {#each toWin as c (c)}
          <FaceTile
            face={isHidden(c, value) ? null : c}
            label="???"
            untold
            locked
            onclick={() => choose(c)}
          />
        {/each}
      </div>
    </div>
  {/if}
</div>
