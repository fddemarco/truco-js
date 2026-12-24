<script lang="ts">
  import Mascot from "./Mascot.svelte";
  import { Visit } from "./visit.svelte";
  import { AT_HOME, tappedAtHome, walks, type Pet } from "./visits";

  // One pet at home: what it does there, over and over, and how it takes a tap.
  let { who }: { who: Pet } = $props();
  // svelte-ignore state_referenced_locally -- PetAtHome makes another one for another pet
  const life = AT_HOME[who];
  // svelte-ignore state_referenced_locally
  const visit = new Visit(who, life[0], {
    begin: (step) => (walks(step) ? 0 : step.ms),
    end: () => visit.play(life),
    tapped: tappedAtHome,
  });
  $effect(() => {
    visit.play(life);
    return () => visit.stop();
  });
</script>

<Mascot {who} step={visit.now} onTap={() => visit.tap()} />
