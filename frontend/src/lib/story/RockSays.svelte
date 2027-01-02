<script lang="ts">
  import { avatarSrc } from "$lib/avatar/avatar";
  import { CHARACTER_NAMES } from "$lib/avatar/names";
  import Marked from "./Marked.svelte";

  // Rock, the player's teacher, explains what comes: his face and one or two sentences.
  // At the end he does it as who he was.
  let { text, was = false }: { text: string; was?: boolean } = $props();
</script>

<figure class="flex items-start gap-3">
  <img
    src={avatarSrc(was ? "rock_champion" : "rock")}
    alt={CHARACTER_NAMES.rock}
    class="h-14 w-14 shrink-0 rounded-full bg-amber-950 object-cover ring-2 ring-amber-300/60"
  />
  <blockquote
    class="rounded-2xl rounded-tl-sm border border-amber-100/15 bg-black/30 px-4 py-3 text-amber-50"
  >
    <Marked {text} />
  </blockquote>
</figure>
