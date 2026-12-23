<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { LUDO_COURSE } from "$lib/ludo/course";
</script>

<LessonPage course={LUDO_COURSE} id={page.params.level ?? ""} />
