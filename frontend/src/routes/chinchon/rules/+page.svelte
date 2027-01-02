<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { CHINCHON_GUIDE } from "$lib/chinchon/guide";
  import en from "$lib/chinchon/rules/en.md?raw";
  import es from "$lib/chinchon/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
</script>

<!-- The rules are docs/rulebook-chinchon.md, in the reader's language. -->
<RulesPage
  name={nameOfGame("chinchon")}
  home="/chinchon"
  guide={CHINCHON_GUIDE}
  rules={{ es, en }}
/>
