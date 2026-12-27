<script lang="ts">
  import StoryPath from "$lib/story/StoryPath.svelte";
  import StoryStart from "$lib/story/StoryStart.svelte";
  import { story } from "$lib/story/story.svelte";
</script>

{#if story().hero}<StoryPath />{:else}<StoryStart />{/if}
