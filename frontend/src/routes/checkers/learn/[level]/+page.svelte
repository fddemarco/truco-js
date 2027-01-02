<script lang="ts">
  import { page } from "$app/state";
  import { CHECKERS_COURSE } from "$lib/checkers/course";
  import LessonPage from "$lib/learn/LessonPage.svelte";
</script>

<LessonPage course={CHECKERS_COURSE} id={page.params.level ?? ""} />
