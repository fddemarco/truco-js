<script lang="ts">
  import {
    colourOf,
    MODIFIERS,
    modName,
    powerOf,
    scopeOf,
    type Catalogue,
  } from "$lib/party/catalog";
  import { HIDDEN_ICON, MOD_ICONS, SHAPES } from "$lib/party/icons";

  interface Props {
    /** A modifier id, "desafiar", or null for a slot still face down. */
    id: string | null;
    /** Pixel size. */
    size?: number;
    /** Dimmed (spent, or not usable now). */
    dim?: boolean;
    class?: string;
    /** The game's modifiers (default: truco's). */
    catalogue?: Catalogue;
  }

  let { id, size = 32, dim = false, class: cls = "", catalogue = MODIFIERS }: Props = $props();

  // Shape: who it affects. Icon: what it does. Colour: how strong it is.
  const scope = $derived(id === null || id === "desafiar" ? "jugador" : scopeOf(id, catalogue));
  const colour = $derived(
    id === null ? "#94a3b8" : colourOf(id === "desafiar" ? 3 : powerOf(id, catalogue)),
  );
  const icon = $derived(
    id === null ? HIDDEN_ICON : (catalogue[id]?.icon ?? MOD_ICONS[id] ?? HIDDEN_ICON),
  );
  const strong = $derived(id !== null && powerOf(id, catalogue) >= 4);
</script>

<svg
  viewBox="0 0 24 24"
  width={size}
  height={size}
  class="marker shrink-0 {strong ? 'strong' : ''} {dim ? 'opacity-40 grayscale' : ''} {cls}"
  style="--c: {colour}"
  role="img"
  aria-label={id === null ? "?" : modName(id, catalogue)}
  data-scope={scope}
>
  <g fill="#1c1209" fill-opacity="0.85" stroke={colour} stroke-width="1.6">
    {@html SHAPES[scope]}
  </g>
  <g
    transform="translate(5.4 5.4) scale(0.55)"
    fill="none"
    stroke={colour}
    stroke-width="2.2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    {@html icon}
  </g>
</svg>

<style>
  .marker {
    filter: drop-shadow(0 0 2px color-mix(in srgb, var(--c) 55%, transparent))
      drop-shadow(0 1px 2px rgba(0, 0, 0, 0.6));
  }
  .marker.strong {
    filter: drop-shadow(0 0 5px var(--c)) drop-shadow(0 1px 2px rgba(0, 0, 0, 0.6));
  }
</style>
