<script lang="ts">
  import StoryPage from "$lib/story/StoryPage.svelte";

  let { data } = $props();
</script>

<StoryPage id={data.tier} />
