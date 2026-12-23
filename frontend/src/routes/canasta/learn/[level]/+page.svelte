<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { CANASTA_COURSE } from "$lib/canasta/course";
</script>

<LessonPage course={CANASTA_COURSE} id={page.params.level ?? ""} />
