<script lang="ts">
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { NAVAL_GUIDE } from "$lib/naval/guide";
  import en from "$lib/naval/rules/en.md?raw";
  import es from "$lib/naval/rules/es.md?raw";
</script>

<!-- The rules are docs/reglamento-batalla-naval.md, in the reader's language. -->
<RulesPage name="Batalla naval" home="/naval" guide={NAVAL_GUIDE} rules={{ es, en }} />
