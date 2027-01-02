<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { WORDBOARD_COURSE } from "$lib/wordboard/course";
</script>

<LessonPage course={WORDBOARD_COURSE} id={page.params.level ?? ""} />
