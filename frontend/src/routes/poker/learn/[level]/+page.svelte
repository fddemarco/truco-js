<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { POKER_COURSE } from "$lib/poker/course";
</script>

<LessonPage course={POKER_COURSE} id={page.params.level ?? ""} />
