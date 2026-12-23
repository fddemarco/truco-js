<script lang="ts">
  import { page } from "$app/state";
  import { DAMAS_COURSE } from "$lib/damas/course";
  import LessonPage from "$lib/learn/LessonPage.svelte";
</script>

<LessonPage course={DAMAS_COURSE} id={page.params.level ?? ""} />
