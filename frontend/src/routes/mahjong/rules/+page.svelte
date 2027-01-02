<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { MAHJONG_GUIDE } from "$lib/mahjong/guide";
  import en from "$lib/mahjong/rules/en.md?raw";
  import es from "$lib/mahjong/rules/es.md?raw";
</script>

<!-- The rules are docs/rulebook-mahjong-solitaire.md, in the reader's language. -->
<RulesPage name={nameOfGame("mahjong")} home="/mahjong" guide={MAHJONG_GUIDE} rules={{ es, en }} />
