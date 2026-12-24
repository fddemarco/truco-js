<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { profile, updateProfile } from "$lib/profile.svelte";

  // Whether a great play earns one of Ignitro's words over the table ($lib/cheers).
</script>

<label class="flex items-start gap-2 text-sm">
  <input
    type="checkbox"
    class="mt-0.5"
    checked={profile.cheers}
    onchange={(e) => updateProfile({ cheers: e.currentTarget.checked })}
  />
  <span>
    <span class="block font-semibold">{t("settings.cheers")}</span>
    <span class="block text-xs text-slate-600">{t("settings.cheersHint")}</span>
  </span>
</label>
