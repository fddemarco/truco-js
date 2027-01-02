<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { HOUSE_COURSE } from "$lib/house/course";
</script>

<LessonPage course={HOUSE_COURSE} id={page.params.level ?? ""} />
