<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { GENERALA_GUIDE } from "$lib/generala/guide";
  import en from "$lib/generala/rules/en.md?raw";
  import es from "$lib/generala/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
</script>

<!-- The rules are docs/rulebook-generala.md, in the reader's language. -->
<RulesPage
  name={nameOfGame("generala")}
  home="/generala"
  guide={GENERALA_GUIDE}
  rules={{ es, en }}
/>
