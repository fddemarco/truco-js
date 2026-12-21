<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { ESCOBA_COURSE } from "$lib/escoba/course";
</script>

<LessonPage course={ESCOBA_COURSE} id={page.params.level ?? ""} />
