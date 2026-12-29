<script lang="ts">
  import "@fontsource/ranchers/latin-400.css";
  import { page } from "$app/state";
  import AccountTrouble from "$lib/account/AccountTrouble.svelte";
  import {
    avatarPortrait,
    CHARACTER_NAMES,
    isSkin,
    wearerOf,
    type Character,
  } from "$lib/avatar/avatar";
  import { backstoryOf } from "$lib/avatar/backstories";
  import FaceTile from "$lib/components/FaceTile.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import { flags } from "$lib/flags";
  import { i18n, t } from "$lib/i18n.svelte";
  import { profile, updateProfile } from "$lib/profile.svelte";
  import { openSheet } from "$lib/setup/sheets";
  import Fosforos from "$lib/shop/Fosforos.svelte";
  import ItemPicture from "$lib/shop/ItemPicture.svelte";
  import { itemOfPet, itemOfSkin, ITEMS, nameOf } from "$lib/shop/items";
  import { buy, isUsed, purse, usedPet } from "$lib/shop/purse.svelte";
  import { clothesName } from "$lib/story/clothes";
  import { prizeOf } from "$lib/story/prizes";
  import { isHidden, isMine, looksWith, mineWith, toWinWith } from "$lib/story/roster";
  import { theme } from "$lib/theme.svelte";
  import UsernameSheet from "./UsernameSheet.svelte";

  // The player as the others see them, sitting at the table: the name on its plate, the avatar
  // with its story, its clothes, and every other avatar to change to. What the player has goes on
  // with one tap; what they haven't won is only looked at, and says how it is won. A skin of the
  // shop's is tried on here, and bought with the button under it.

  /** The one being looked at without having it, in the place of the one in use. */
  let looking = $state<Character | null>(null);
  const shown = $derived(looking ?? profile.character);
  const who = $derived(wearerOf(shown));
  const secret = $derived(isHidden(shown, profile.character));
  const story = $derived(backstoryOf(shown));
  const prize = $derived(looking && prizeOf(looking));
  /** The skin being tried on. */
  const skin = $derived(looking && isSkin(looking) ? itemOfSkin(looking) : null);
  const missing = $derived(skin ? skin.price - purse.fosforos : 0);

  const mine = $derived(mineWith(profile.character));
  const toWin = $derived(toWinWith(profile.character));
  const looks = $derived(secret ? [] : looksWith(who, profile.character));
  const worn = $derived(wearerOf(profile.character));

  /** What the shop's things in use are: the back of the cards, and the pet at this time of day. */
  const pet = $derived(usedPet(theme.night));
  const brought = $derived(
    [ITEMS.find((item) => item.kind === "back" && isUsed(item)), pet && itemOfPet(pet)].flatMap(
      (item) =>
        flags.shop && item && (item.kind === "back" || item.kind === "pet")
          ? [{ kind: item.kind, item }]
          : [],
    ),
  );

  function choose(c: Character) {
    const open = isMine(c) || c === profile.character;
    looking = open ? null : c;
    if (open) updateProfile({ character: c });
  }
  /** Someone's own tile: whoever is in use keeps what they wear. */
  const pick = (c: Character) => choose(c === worn ? profile.character : c);
</script>

<div class="page theme-table table-panel" class:few={!flags.story}>
  <section class="you" aria-label={t("profile.title")}>
    <div class="stage">
      {#if !flags.shop}
        <a href="/" class="back" aria-label={t("menu.back")} title={t("menu.back")}
          ><Icon name="chevronLeft" class="h-6 w-6" /></a
        >
      {/if}
      {#if secret}
        <span class="figure unknown" aria-hidden="true">?</span>
      {:else}
        {#key shown}
          <img
            class="figure"
            class:locked={looking && !skin}
            src={avatarPortrait(shown)}
            alt={CHARACTER_NAMES[shown]}
            width="512"
            height="512"
          />
        {/key}
      {/if}
      <div class="edge" aria-hidden="true"></div>
      <button type="button" class="plate" onclick={() => openSheet("username")}>
        <span class="truncate">{profile.name}</span>
        <Icon name="pencil" class="h-4 w-4 shrink-0" />
        <span class="sr-only">{t("profile.rename")}</span>
      </button>
      {#if brought.length}
        <ul class="brought">
          {#each brought as { kind, item } (kind)}
            <li>
              <a
                href="/shop"
                title={nameOf(item)}
                aria-label="{t(`profile.${kind}`)}: {nameOf(item)}"
                ><span class="slot"><ItemPicture {item} /></span><span aria-hidden="true"
                  >{t(`profile.${kind}`)}</span
                ></a
              >
            </li>
          {/each}
        </ul>
      {/if}
    </div>

    <div class="card-text">
      <h1>{secret ? "???" : CHARACTER_NAMES[shown]}</h1>
      <p class="line" role="status">
        {#if secret}<Icon name="lock" class="mx-auto h-5 w-5" /><span class="sr-only"
            >{t("profile.locked")}</span
          >
        {:else if skin}{nameOf(skin)}
        {:else if looking && prize}<a href="/truco/story"
            ><Icon name="lock" class="h-4 w-4 shrink-0" />{t(
              prize.champion ? "profile.howSeries" : "profile.howLeague",
              { league: t(`truco.story.${prize.tier}`) },
            )}</a
          >
        {:else}{story.line[i18n.locale]}{/if}
      </p>
      {#if skin}
        <div class="story sale">
          <button
            type="button"
            class="btn btn-primary min-h-12 items-center justify-center gap-3 px-8 text-base"
            disabled={missing > 0}
            onclick={async () => (await buy(skin)) && (looking = null)}
            >{t("profile.buy")}<Fosforos n={skin.price} /></button
          >
          <AccountTrouble />
          {#if missing > 0}
            <p>
              {t("shop.short", { n: missing })}
              {t("profile.earn")}
            </p>
          {/if}
          {#if flags.payments}
            <p><a href="/shop" class="underline">{t("shop.full.too")}</a></p>
          {/if}
        </div>
      {:else}
        <p class="story">{secret ? t("profile.secret") : story.story[i18n.locale]}</p>
      {/if}
    </div>
  </section>

  <div class="choices">
    {#if flags.story || flags.shop}
      <section aria-labelledby="profile-looks">
        <h2 id="profile-looks">{t("profile.clothes")}</h2>
        <div class="looks">
          {#each looks as c (c)}
            <FaceTile
              face={c}
              label={clothesName(c) ?? t("profile.ownClothes")}
              used={profile.character === c}
              seen={looking === c}
              locked={!isSkin(c) && !isMine(c)}
              price={isSkin(c) && !isMine(c) && profile.character !== c
                ? itemOfSkin(c).price
                : undefined}
              onclick={() => choose(c)}
            />
          {/each}
        </div>
      </section>
    {/if}
    <section aria-labelledby="profile-avatars">
      <h2 id="profile-avatars">{t("profile.characters")}</h2>
      <div class="faces">
        {#each mine as c (c)}
          <FaceTile
            face={c === worn ? profile.character : c}
            label={CHARACTER_NAMES[c]}
            used={c === worn}
            onclick={() => pick(c)}
          />
        {/each}
      </div>
    </section>
    {#if toWin.length}
      <section aria-labelledby="profile-to-win">
        <h2 id="profile-to-win">{t("profile.toWin")}</h2>
        <div class="faces">
          {#each toWin as c (c)}
            {@const hidden = isHidden(c, profile.character)}
            <FaceTile
              face={hidden ? null : c}
              label={hidden ? "???" : CHARACTER_NAMES[c]}
              seen={looking === c}
              locked
              onclick={() => choose(c)}
            />
          {/each}
        </div>
      </section>
    {/if}
  </div>
</div>

{#if page.state.sheet === "username"}<UsernameSheet />{/if}

<style>
  .page {
    display: flex;
    height: 100%;
    flex-direction: column;
    border-radius: 1rem;
  }
  .stage {
    position: relative;
    display: flex;
    height: clamp(11rem, 33dvh, 19rem);
    justify-content: center;
    overflow: hidden;
    background: radial-gradient(
      ellipse 60% 85% at 50% 38%,
      rgb(255 214 140 / 0.42),
      rgb(255 190 90 / 0.1) 60%,
      transparent
    );
  }
  .figure {
    width: auto;
    height: calc(100% - 1.6rem);
    margin-top: 0.4rem;
    object-fit: contain;
    animation: sit 0.22s ease-out;
  }
  .figure.locked {
    opacity: 0.55;
    filter: grayscale(1);
  }
  .unknown {
    display: grid;
    place-items: center;
    font-size: 8rem;
    font-weight: 900;
    line-height: 1;
    color: rgb(253 230 138 / 0.6);
  }
  @keyframes sit {
    from {
      transform: translateY(0.9rem);
      opacity: 0;
    }
  }
  /* The near side of the table, where the plate with the name stands. */
  .edge {
    position: absolute;
    right: -12%;
    bottom: -1.4rem;
    left: -12%;
    height: 4.6rem;
    border-top: 0.5rem solid var(--table-rim-lit);
    border-radius: 50% 50% 0 0 / 60% 60% 0 0;
    background: var(--table-felt-lit);
    box-shadow:
      0 -0.4rem 1rem rgb(0 0 0 / 0.4),
      inset 0 0.35rem 0.6rem rgb(0 0 0 / 0.45);
  }
  .plate {
    position: absolute;
    bottom: 0.35rem;
    left: 50%;
    display: flex;
    max-width: 80%;
    min-height: 2.75rem;
    align-items: center;
    gap: 0.5rem;
    transform: translateX(-50%);
    border-radius: 0.6rem;
    padding: 0 1rem;
    background: linear-gradient(#f6dc97, #cf9b43 55%, #b88232);
    box-shadow:
      inset 0 0 0 1px rgb(255 246 214 / 0.65),
      0 0.25rem 0 #6d4615,
      0 0.6rem 0.9rem rgb(0 0 0 / 0.45);
    color: #3a2208;
    font-size: 1.25rem;
    font-weight: 900;
  }
  .plate:focus-visible,
  .back:focus-visible {
    outline: 3px solid var(--color-amber-200);
    outline-offset: 2px;
  }
  .back {
    position: absolute;
    z-index: 1;
    top: 0.5rem;
    left: 0.5rem;
    display: grid;
    width: 2.75rem;
    height: 2.75rem;
    place-items: center;
    border-radius: 50%;
    color: var(--color-amber-100);
  }
  .brought {
    position: absolute;
    top: 0.6rem;
    right: 0.6rem;
    display: grid;
    gap: 0.4rem;
  }
  .brought a {
    display: grid;
    justify-items: center;
    font-size: 0.6875rem;
    font-weight: 600;
    color: var(--color-amber-100);
  }
  .slot {
    display: grid;
    width: 3.5rem;
    height: 3.5rem;
    place-items: center;
    overflow: hidden;
    border: 1px solid rgb(255 236 200 / 0.3);
    border-radius: 0.75rem;
    background: rgb(0 0 0 / 0.35);
  }

  .card-text {
    padding: 0.7rem 1rem 0.2rem;
    text-align: center;
  }
  h1 {
    font-family: "Ranchers", "Arial Black", sans-serif;
    font-size: 2rem;
    line-height: 1;
    color: var(--color-amber-200);
  }
  .line {
    min-height: 1.5rem;
    line-height: 1.5rem;
    margin-top: 0.2rem;
    font-weight: 700;
    color: var(--color-amber-50);
  }
  .line a {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  /* Room for the longest one, so that nothing under it moves from one avatar to the next. */
  .story {
    min-height: 5lh;
    margin: 0.35rem auto 0;
    max-width: 34rem;
    font-size: 0.875rem;
    line-height: 1.4;
    text-wrap: pretty;
    color: var(--table-ink);
  }

  .sale {
    display: grid;
    align-content: center;
    justify-items: center;
    gap: 0.5rem;
  }

  .choices {
    min-height: 0;
    flex: 1;
    padding: 0.6rem 0.9rem 1rem;
    overflow-y: auto;
    overscroll-behavior: contain;
    background: rgb(0 0 0 / 0.25);
  }
  .choices section + section {
    margin-top: 0.9rem;
  }
  h2 {
    margin-bottom: 0.45rem;
    font-weight: 900;
    color: var(--color-amber-200);
  }
  .faces,
  .looks {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.6rem;
  }

  @media (max-width: 23.75rem) {
    .story {
      min-height: 6lh;
    }
  }
  @media (min-width: 48rem) {
    .page {
      max-width: 64rem;
      max-height: 46rem;
      margin-inline: auto;
      flex-direction: row;
    }
    .you {
      display: flex;
      width: 46%;
      flex-direction: column;
    }
    .stage {
      height: auto;
      min-height: 0;
      flex: 1;
    }
    .card-text {
      padding-block: 1.1rem 1rem;
    }
    .story {
      min-height: 6lh;
    }
    .choices {
      padding: 1.25rem;
    }
    /* Only the ten of always: bigger, instead of half a panel of wood. */
    .few {
      max-height: 41rem;
    }
    .few .faces {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
    .faces,
    .looks {
      gap: 0.8rem;
    }
  }
  @media (min-width: 64rem) {
    .card-text {
      padding-inline: 1.5rem;
    }
    .story {
      min-height: 5lh;
      font-size: 1rem;
    }
  }
  /* Too low for both: the page scrolls as one, instead of a slit of faces. */
  @media (max-width: 47.99rem) and (max-height: 38rem) {
    .page {
      overflow-y: auto;
    }
    .choices {
      min-height: auto;
      flex: none;
      overflow: visible;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .figure {
      animation: none;
    }
  }
</style>
