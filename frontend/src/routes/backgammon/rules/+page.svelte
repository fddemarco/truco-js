<script lang="ts">
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { BACKGAMMON_GUIDE } from "$lib/backgammon/guide";
  import en from "$lib/backgammon/rules/en.md?raw";
  import es from "$lib/backgammon/rules/es.md?raw";
</script>

<!-- The rules are docs/reglamento-backgammon.md, in the reader's language. -->
<RulesPage name="Backgammon" home="/backgammon" guide={BACKGAMMON_GUIDE} rules={{ es, en }} />
