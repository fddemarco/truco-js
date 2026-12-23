<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { BURAKO_COURSE } from "$lib/burako/course";
</script>

<LessonPage course={BURAKO_COURSE} id={page.params.level ?? ""} />
