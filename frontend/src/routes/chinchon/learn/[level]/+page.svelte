<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { CHINCHON_COURSE } from "$lib/chinchon/course";
</script>

<LessonPage course={CHINCHON_COURSE} id={page.params.level ?? ""} />
