<script lang="ts">
  import { avatarSrc, CHARACTER_NAMES } from "$lib/avatar/avatar";

  // Roca, the player's teacher, explains what comes: his face and one or two sentences.
  let { text }: { text: string } = $props();
</script>

<figure class="flex items-start gap-3">
  <img
    src={avatarSrc("roca")}
    alt={CHARACTER_NAMES.roca}
    class="h-14 w-14 shrink-0 rounded-full bg-amber-950 object-cover ring-2 ring-amber-300/60"
  />
  <blockquote
    class="rounded-2xl rounded-tl-sm border border-amber-100/15 bg-black/30 px-4 py-3 text-amber-50"
  >
    {text}
  </blockquote>
</figure>
