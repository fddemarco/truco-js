<script lang="ts">
  import { avatarPortrait, type Character } from "$lib/avatar/avatar";
  import { t } from "$lib/i18n.svelte";
  import Fosforos from "$lib/shop/Fosforos.svelte";
  import Icon from "./Icon.svelte";

  // An avatar to choose, by its face: the profile's and the seat picker's. The one in use has the
  // gold border and the tick, as everything that is put on; a locked one is dimmed, with a lock.
  // One of the shop's says its price until it is bought, under its name: the picture is what is sold.
  interface Props {
    /** The face shown; null: a question mark, for the one that isn't told. */
    face: Character | null;
    label: string;
    used?: boolean;
    /** Being looked at without being in use. */
    seen?: boolean;
    locked?: boolean;
    /** In fósforos; without it, it isn't for sale. */
    price?: number;
    disabled?: boolean;
    onclick: () => void;
  }
  let {
    face,
    label,
    used = false,
    seen = false,
    locked = false,
    price,
    disabled,
    onclick,
  }: Props = $props();
</script>

<button type="button" class="face" class:used class:seen aria-pressed={used} {disabled} {onclick}>
  <span class="picture" class:locked>
    {#if face}
      <img src={avatarPortrait(face)} alt="" width="96" height="96" loading="lazy" />
    {:else}
      <span aria-hidden="true" class="text-4xl font-black text-amber-200/70">?</span>
    {/if}
  </span>
  <span class="label">{label}</span>
  {#if price !== undefined}<span class="price"><Fosforos n={price} /></span>{/if}
  {#if used}
    <span class="mark tick" aria-hidden="true"><Icon name="check" class="h-3 w-3" /></span>
  {:else if locked}
    <span class="mark lock"
      ><Icon name="lock" class="h-3 w-3" /><span class="sr-only">{t("profile.locked")}</span></span
    >
  {/if}
</button>

<style>
  .face {
    position: relative;
    display: flex;
    width: 100%;
    min-width: 0;
    flex-direction: column;
    align-items: center;
    gap: 0.15rem;
    border-radius: 0.85rem;
    padding-bottom: 0.2rem;
    font-size: 0.6875rem;
    font-weight: 600;
    outline: 2px solid transparent;
    outline-offset: -2px;
  }
  .picture {
    position: relative;
    display: grid;
    width: 100%;
    aspect-ratio: 1;
    place-items: center;
    overflow: hidden;
    border-radius: 0.75rem;
    background: radial-gradient(circle at 50% 35%, rgb(255 236 200 / 0.24), rgb(0 0 0 / 0.28));
  }
  .price {
    display: flex;
    border-radius: 999px;
    padding: 0.15rem 0.45rem 0.15rem 0.3rem;
    background: #14252c;
    color: var(--color-amber-300);
    font-size: 0.7rem;
    line-height: 1;
  }
  /* The face, not the whole bust: it has to be known at the size of a thumb. */
  .picture img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    transform: scale(1.3) translateY(8%);
  }
  .picture.locked img {
    opacity: 0.45;
    filter: grayscale(1);
  }
  .face:hover:not(:disabled) .picture {
    box-shadow: inset 0 0 0 2px rgb(255 236 200 / 0.45);
  }
  .face.seen .picture {
    box-shadow: inset 0 0 0 2px var(--color-amber-100);
  }
  .face.used .picture {
    box-shadow:
      inset 0 0 0 3px var(--color-amber-400),
      0 0 0.9rem rgb(251 191 36 / 0.35);
  }
  .face:focus-visible {
    outline-color: var(--color-amber-400);
  }
  .face:disabled {
    opacity: 0.3;
  }
  /* A long name takes the gaps at its sides. */
  .label {
    max-width: calc(100% + 0.55rem);
    margin-inline: -0.275rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    letter-spacing: -0.01em;
  }
  .mark {
    position: absolute;
    top: -0.3rem;
    right: -0.3rem;
    display: grid;
    width: 1.3rem;
    height: 1.3rem;
    place-items: center;
    border-radius: 50%;
  }
  .tick {
    background: var(--color-amber-400);
    color: #451a03;
  }
  .lock {
    top: 0.2rem;
    right: 0.2rem;
    background: rgb(0 0 0 / 0.65);
    color: var(--color-amber-200);
  }
</style>
