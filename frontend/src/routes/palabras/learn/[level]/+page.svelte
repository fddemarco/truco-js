<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { PALABRAS_COURSE } from "$lib/palabras/course";
</script>

<LessonPage course={PALABRAS_COURSE} id={page.params.level ?? ""} />
