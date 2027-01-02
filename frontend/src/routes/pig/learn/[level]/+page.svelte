<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { PIG_COURSE } from "$lib/pig/course";
</script>

<LessonPage course={PIG_COURSE} id={page.params.level ?? ""} />
