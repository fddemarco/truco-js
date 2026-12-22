<script lang="ts">
  import { page } from "$app/state";
  import LessonPage from "$lib/learn/LessonPage.svelte";
  import { MAHJONG_COURSE } from "$lib/mahjong/course";
</script>

<LessonPage course={MAHJONG_COURSE} id={page.params.level ?? ""} />
