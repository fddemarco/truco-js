<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { HOUSE_GUIDE } from "$lib/house/guide";
  import en from "$lib/house/rules/en.md?raw";
  import es from "$lib/house/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
</script>

<!-- The rules are docs/rulebook-steal-the-house.md, in the reader's language. -->
<RulesPage name={nameOfGame("house")} home="/house" guide={HOUSE_GUIDE} rules={{ es, en }} />
