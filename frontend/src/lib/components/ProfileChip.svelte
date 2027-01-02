<script lang="ts">
  import { avatarPortrait } from "$lib/avatar/avatar";
  import { CHARACTER_NAMES } from "$lib/avatar/names";
  import { t } from "$lib/i18n.svelte";
  import { profile } from "$lib/profile.svelte";

  // The player's own portrait and name in a home screen's corner, a link to their profile.
  // `compact` leaves the name off on a phone, where the corner shares the top with a back link.
  let { compact = false }: { compact?: boolean } = $props();
</script>

<a
  href="/profile"
  class="flex min-w-0 items-center gap-2 rounded-full bg-slate-950/45 py-1 pl-1 {compact
    ? 'pr-1 sm:pr-4'
    : 'pr-4'} text-sm font-semibold text-white backdrop-blur hover:bg-slate-950/65"
  aria-label={profile.name ? `${profile.name}, ${t("home.profile")}` : t("home.profile")}
  title={t("home.profile")}
>
  <img
    src={avatarPortrait(profile.character)}
    alt={CHARACTER_NAMES[profile.character]}
    class="h-8 w-8 rounded-full bg-black/20 object-cover"
  />
  <span class="max-w-32 min-w-0 truncate {compact ? 'max-sm:hidden' : ''}"
    >{profile.name || t("home.profile")}</span
  >
</a>
