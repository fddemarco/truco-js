<script lang="ts">
  import { BURAKO_GUIDE } from "$lib/burako/guide";
  import en from "$lib/burako/rules/en.md?raw";
  import es from "$lib/burako/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { t } from "$lib/i18n.svelte";
</script>

<!-- The rules are docs/reglamento-burako.md, in the reader's language. -->
<RulesPage name={t("burako.title")} home="/burako" guide={BURAKO_GUIDE} rules={{ es, en }} />
