<script lang="ts">
  import { GENERALA_GUIDE } from "$lib/generala/guide";
  import en from "$lib/generala/rules/en.md?raw";
  import es from "$lib/generala/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
</script>

<!-- The rules are docs/reglamento-generala.md, in the reader's language. -->
<RulesPage name="Generala" home="/generala" guide={GENERALA_GUIDE} rules={{ es, en }} />
