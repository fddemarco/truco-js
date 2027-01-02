<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { LUDO_GUIDE } from "$lib/ludo/guide";
  import en from "$lib/ludo/rules/en.md?raw";
  import es from "$lib/ludo/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
</script>

<!-- The rules are docs/rulebook-ludo.md, in the reader's language. -->
<RulesPage name={nameOfGame("ludo")} home="/ludo" guide={LUDO_GUIDE} rules={{ es, en }} />
