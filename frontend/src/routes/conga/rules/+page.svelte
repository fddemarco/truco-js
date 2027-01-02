<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { CONGA_GUIDE } from "$lib/conga/guide";
  import en from "$lib/conga/rules/en.md?raw";
  import es from "$lib/conga/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
</script>

<!-- The rules are docs/rulebook-conga.md, in the reader's language. -->
<RulesPage name={nameOfGame("conga")} home="/conga" guide={CONGA_GUIDE} rules={{ es, en }} />
