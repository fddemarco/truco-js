<script lang="ts">
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { t } from "$lib/i18n.svelte";
  import { MAHJONG_GUIDE } from "$lib/mahjong/guide";
  import en from "$lib/mahjong/rules/en.md?raw";
  import es from "$lib/mahjong/rules/es.md?raw";
</script>

<!-- The rules are docs/reglamento-mahjong-solitario.md, in the reader's language. -->
<RulesPage name={t("mahjong.title")} home="/mahjong" guide={MAHJONG_GUIDE} rules={{ es, en }} />
