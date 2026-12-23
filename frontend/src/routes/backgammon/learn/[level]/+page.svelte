<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { BACKGAMMON_COURSE } from "$lib/backgammon/course";
</script>

<LessonPage course={BACKGAMMON_COURSE} id={page.params.level ?? ""} />
