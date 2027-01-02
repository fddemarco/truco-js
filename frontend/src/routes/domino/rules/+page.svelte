<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { DOMINO_GUIDE } from "$lib/domino/guide";
  import en from "$lib/domino/rules/en.md?raw";
  import es from "$lib/domino/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
</script>

<!-- The rules are docs/rulebook-domino.md, in the reader's language. -->
<RulesPage name={nameOfGame("domino")} home="/domino" guide={DOMINO_GUIDE} rules={{ es, en }} />
