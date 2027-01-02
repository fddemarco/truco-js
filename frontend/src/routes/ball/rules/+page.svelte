<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { BALL_GUIDE } from "$lib/ball/guide";
  import en from "$lib/ball/rules/en.md?raw";
  import es from "$lib/ball/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
</script>

<!-- The rules are docs/rulebook-ball.md, in the reader's language. -->
<RulesPage name={nameOfGame("ball")} home="/ball" guide={BALL_GUIDE} rules={{ es, en }} />
