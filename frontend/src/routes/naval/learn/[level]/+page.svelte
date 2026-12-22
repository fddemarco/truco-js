<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { NAVAL_COURSE } from "$lib/naval/course";
</script>

<LessonPage course={NAVAL_COURSE} id={page.params.level ?? ""} />
