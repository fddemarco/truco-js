<script lang="ts">
  import { fade } from "svelte/transition";
  import { usedPet } from "$lib/shop/purse.svelte";
  import { theme } from "$lib/theme.svelte";
  import PetStay from "./PetStay.svelte";
  import { mascotOf } from "./visits";

  // Who lives on the phone's home screen: the pets the player chose in the shop, one by day
  // and one by night. Where there is no shop, Nocturna by night and Pochoclo by day.
  const who = $derived(usedPet(theme.night) ?? mascotOf(theme.night));
</script>

{#key who}
  <div data-testid="pet-at-home" data-pet={who} in:fade={{ duration: 400 }}>
    <PetStay {who} />
  </div>
{/key}
