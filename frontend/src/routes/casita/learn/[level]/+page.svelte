<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { CASITA_COURSE } from "$lib/casita/course";
</script>

<LessonPage course={CASITA_COURSE} id={page.params.level ?? ""} />
