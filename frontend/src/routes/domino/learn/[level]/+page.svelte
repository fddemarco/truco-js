<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { DOMINO_COURSE } from "$lib/domino/course";
</script>

<LessonPage course={DOMINO_COURSE} id={page.params.level ?? ""} />
