<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { ESCOBA_GUIDE } from "$lib/escoba/guide";
  import en from "$lib/escoba/rules/en.md?raw";
  import es from "$lib/escoba/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
</script>

<!-- The rules are docs/rulebook-escoba-15.md, in the reader's language. -->
<RulesPage name={nameOfGame("escoba")} home="/escoba" guide={ESCOBA_GUIDE} rules={{ es, en }} />
