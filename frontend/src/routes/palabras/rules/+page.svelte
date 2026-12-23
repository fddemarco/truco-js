<script lang="ts">
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { PALABRAS_GUIDE } from "$lib/palabras/guide";
  import en from "$lib/palabras/rules/en.md?raw";
  import es from "$lib/palabras/rules/es.md?raw";
  import { NAME } from "$lib/palabras/types";
</script>

<!-- The rules are docs/reglamento-palabras.md, in the reader's language. -->
<RulesPage name={NAME} home="/palabras" guide={PALABRAS_GUIDE} rules={{ es, en }} />
