<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { CANASTA_GUIDE } from "$lib/canasta/guide";
  import en from "$lib/canasta/rules/en.md?raw";
  import es from "$lib/canasta/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
</script>

<!-- The rules are docs/rulebook-canasta.md, in the reader's language. -->
<RulesPage name={nameOfGame("canasta")} home="/canasta" guide={CANASTA_GUIDE} rules={{ es, en }} />
