<script lang="ts">
  import LanguageToggle from "./LanguageToggle.svelte";
  import ProfileChip from "./ProfileChip.svelte";
  import ThemeToggle from "./ThemeToggle.svelte";

  // A home screen's top-right corner (the hub and each game's home): the language, day or
  // night, then the player's own profile. `compact`: the profile without its name on a phone, for a home with a
  // back link in the other corner.
  let { compact = false }: { compact?: boolean } = $props();
</script>

<!-- The hub keeps clear of its full-screen button (top left): a long name is cut short instead. -->
<div
  class="absolute top-4 right-4 z-10 flex items-center justify-end gap-2 {compact ? '' : 'left-16'}"
>
  <LanguageToggle />
  <ThemeToggle />
  <ProfileChip {compact} />
</div>
