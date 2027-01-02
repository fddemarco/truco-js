<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import CHECKERS_GUIDE from "$lib/checkers/guide";
  import en from "$lib/checkers/rules/en.md?raw";
  import es from "$lib/checkers/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
</script>

<!-- The rules are docs/rulebook-checkers.md, in the reader's language. -->
<RulesPage
  name={nameOfGame("checkers")}
  home="/checkers"
  guide={CHECKERS_GUIDE}
  rules={{ es, en }}
/>
