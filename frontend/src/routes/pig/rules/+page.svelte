<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { PIG_GUIDE } from "$lib/pig/guide";
  import en from "$lib/pig/rules/en.md?raw";
  import es from "$lib/pig/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
</script>

<!-- The rules are docs/rulebook-pig.md, in the reader's language. -->
<RulesPage name={nameOfGame("pig")} home="/pig" guide={PIG_GUIDE} rules={{ es, en }} />
