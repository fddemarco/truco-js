<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { BURAKO_GUIDE } from "$lib/burako/guide";
  import en from "$lib/burako/rules/en.md?raw";
  import es from "$lib/burako/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
</script>

<!-- The rules are docs/rulebook-burako.md, in the reader's language. -->
<RulesPage name={nameOfGame("burako")} home="/burako" guide={BURAKO_GUIDE} rules={{ es, en }} />
