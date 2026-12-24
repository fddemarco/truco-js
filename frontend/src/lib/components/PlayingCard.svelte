<script lang="ts">
  import { backClass, cardBack } from "$lib/cardBack";
  import { cardName, cardSrc, COMODINES, type Suit } from "$lib/cards";
  import CardImage from "./CardImage.svelte";

  type Common = { class?: string; style?: string };
  type Props =
    | ({ number: number; suit: Suit; faceDown?: boolean } & Common)
    | ({ comodin: 1 | 2 } & Common)
    | ({ faceDown: true } & Common);

  let props: Props = $props();

  const image = $derived.by(() => {
    if ("comodin" in props) return { src: COMODINES[props.comodin - 1], alt: "Comodín" };
    if (props.faceDown || !("suit" in props))
      return { src: cardBack(), alt: "Dorso", back: backClass() };
    return { src: cardSrc(props.number, props.suit), alt: cardName(props.number, props.suit) };
  });
</script>

{#snippet star()}
  <!-- no art for the comodines: a star and the name, at any width -->
  <span class="flex flex-col items-center [overflow-wrap:anywhere]"
    ><span class="text-[1.4em] text-amber-500" aria-hidden="true">★</span>{image.alt}</span
  >
{/snippet}

<CardImage
  src={image.src}
  alt={image.alt}
  class="{image.back ?? ''} {props.class ?? ''}"
  style={props.style}
  fallback={"comodin" in props ? star : undefined}
/>
