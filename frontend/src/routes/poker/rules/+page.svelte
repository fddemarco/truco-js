<script lang="ts">
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { POKER_GUIDE } from "$lib/poker/guide";
  import en from "$lib/poker/rules/en.md?raw";
  import es from "$lib/poker/rules/es.md?raw";
</script>

<!-- The rules are docs/reglamento-poker.md, in the reader's language. -->
<RulesPage name="Póker" home="/poker" guide={POKER_GUIDE} rules={{ es, en }} />
