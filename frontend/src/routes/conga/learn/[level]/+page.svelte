<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { CONGA_COURSE } from "$lib/conga/course";
</script>

<LessonPage course={CONGA_COURSE} id={page.params.level ?? ""} />
