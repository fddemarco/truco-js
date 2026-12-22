<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { SOLITARIO_COURSE } from "$lib/solitario/course";
</script>

<LessonPage course={SOLITARIO_COURSE} id={page.params.level ?? ""} />
