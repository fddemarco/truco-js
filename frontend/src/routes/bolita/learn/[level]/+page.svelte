<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { BOLITA_COURSE } from "$lib/bolita/course";
</script>

<LessonPage course={BOLITA_COURSE} id={page.params.level ?? ""} />
