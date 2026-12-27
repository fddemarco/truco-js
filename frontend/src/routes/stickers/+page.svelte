<script lang="ts">
  import Stickers from "$lib/stickers/Stickers.svelte";

  let { data } = $props();
</script>

<Stickers packs={data.packs} />
