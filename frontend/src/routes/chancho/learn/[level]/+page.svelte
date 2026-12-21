<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { CHANCHO_COURSE } from "$lib/chancho/course";
</script>

<LessonPage course={CHANCHO_COURSE} id={page.params.level ?? ""} />
