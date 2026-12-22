<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { GENERALA_COURSE } from "$lib/generala/course";
</script>

<LessonPage course={GENERALA_COURSE} id={page.params.level ?? ""} />
