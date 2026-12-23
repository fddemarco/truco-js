<script lang="ts">
  import { BOLITA_GUIDE } from "$lib/bolita/guide";
  import en from "$lib/bolita/rules/en.md?raw";
  import es from "$lib/bolita/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { t } from "$lib/i18n.svelte";
</script>

<!-- The rules are docs/reglamento-bolita.md, in the reader's language. -->
<RulesPage name={t("bolita.title")} home="/bolita" guide={BOLITA_GUIDE} rules={{ es, en }} />
