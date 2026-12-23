<script lang="ts">
  import { CHINCHON_GUIDE } from "$lib/chinchon/guide";
  import en from "$lib/chinchon/rules/en.md?raw";
  import es from "$lib/chinchon/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { t } from "$lib/i18n.svelte";
</script>

<!-- The rules are docs/reglamento-chinchon.md, in the reader's language. -->
<RulesPage name={t("chinchon.title")} home="/chinchon" guide={CHINCHON_GUIDE} rules={{ es, en }} />
