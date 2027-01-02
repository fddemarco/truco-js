<script lang="ts">
  import { englishCardName } from "$lib/cardText";
  import { t } from "$lib/i18n.svelte";
  import {
    ENGLISH_BACK,
    englishCardSrc,
    jokerSrc,
    type EnglishSuit,
    type Joker,
  } from "$lib/englishCards";
  import CardImage from "./CardImage.svelte";

  /** A card of the English deck, sized and used like the Spanish deck's `PlayingCard`. */
  type Common = { class?: string; style?: string };
  type Props =
    | ({ number: number; suit: EnglishSuit; faceDown?: boolean } & Common)
    | ({ joker: Joker; faceDown?: boolean } & Common)
    | ({ faceDown: true } & Common);

  let props: Props = $props();

  const image = $derived.by(() => {
    if (props.faceDown)
      return { src: ENGLISH_BACK, alt: t("card.back"), back: "card-back english" };
    if ("joker" in props) return { src: jokerSrc(props.joker), alt: "Joker" };
    if ("suit" in props)
      return {
        src: englishCardSrc(props.number, props.suit),
        alt: englishCardName(props.number, props.suit),
      };
    return { src: ENGLISH_BACK, alt: t("card.back"), back: "card-back english" };
  });
</script>

<CardImage
  src={image.src}
  alt={image.alt}
  class="{image.back ?? ''} {props.class ?? ''}"
  style={props.style}
/>
