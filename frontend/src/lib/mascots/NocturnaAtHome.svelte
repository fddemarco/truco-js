<script lang="ts">
  import { onDestroy } from "svelte";
  import { MediaQuery } from "svelte/reactivity";
  import { fade } from "svelte/transition";
  import { theme } from "$lib/theme.svelte";
  import Mascot from "./Mascot.svelte";
  import { Visit } from "./visit.svelte";
  import { catAtHome, tapped, walks } from "./visits";

  // Nocturna on the hub, by night and on a wide screen: she watches, sleeps, and takes a tap as
  // she does beside a table. She has nothing with her here.
  const wide = new MediaQuery("(min-width: 1200px)", false);
  const visit = new Visit("cat", catAtHome[0], {
    begin: (step) => (walks(step) ? 0 : step.ms),
    end: () => visit.play(catAtHome),
    tapped,
  });
  const here = $derived(theme.night && wide.current);
  $effect(() => {
    if (!here) return;
    visit.play(catAtHome);
    return () => visit.stop();
  });
  onDestroy(() => visit.stop());
</script>

{#if here}
  <div class="nocturna" data-testid="nocturna" transition:fade={{ duration: 700 }}>
    <Mascot who="cat" step={visit.now} onTap={() => visit.tap()} />
  </div>
{/if}

<style>
  .nocturna {
    width: 11.5rem;
  }
  /* Lying down, the drawing has her to the left: her middle stays where she sits. */
  .nocturna :global([data-pose="lie"]) {
    transform: translateX(9%);
  }
</style>
