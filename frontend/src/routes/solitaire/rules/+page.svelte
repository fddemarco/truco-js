<script lang="ts">
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { t } from "$lib/i18n.svelte";
  import { SOLITAIRE_GUIDE } from "$lib/solitaire/guide";
  import en from "$lib/solitaire/rules/en.md?raw";
  import es from "$lib/solitaire/rules/es.md?raw";
</script>

<!-- The rules are docs/rulebook-solitaire.md, in the reader's language. -->
<RulesPage
  name={t("solitaire.title")}
  home="/solitaire"
  guide={SOLITAIRE_GUIDE}
  rules={{ es, en }}
/>
