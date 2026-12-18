<script lang="ts">
  import { avatarPortrait, CHARACTER_NAMES } from "$lib/avatar/avatar";
  import { t } from "$lib/i18n.svelte";
  import { profile } from "$lib/profile.svelte";

  // The player's own portrait and name in a home screen's corner, a link to their profile.
</script>

<a
  href="/settings/profile"
  class="absolute top-4 right-4 z-10 flex items-center gap-2 rounded-full bg-slate-950/45 py-1 pr-4 pl-1 text-sm font-semibold text-white backdrop-blur hover:bg-slate-950/65"
  aria-label={t("home.profile")}
  title={t("home.profile")}
>
  <img
    src={avatarPortrait(profile.character)}
    alt={CHARACTER_NAMES[profile.character]}
    class="h-8 w-8 rounded-full bg-black/20 object-cover"
  />
  <span class="max-w-32 truncate">{profile.name || t("home.profile")}</span>
</a>
