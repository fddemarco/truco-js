<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { WORDBOARD_GUIDE } from "$lib/wordboard/guide";
  import en from "$lib/wordboard/rules/en.md?raw";
  import es from "$lib/wordboard/rules/es.md?raw";
</script>

<!-- The rules are docs/rulebook-wordboard.md, in the reader's language. -->
<RulesPage
  name={nameOfGame("wordboard")}
  home="/wordboard"
  guide={WORDBOARD_GUIDE}
  rules={{ es, en }}
/>
