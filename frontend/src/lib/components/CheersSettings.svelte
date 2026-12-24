<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { profile, updateProfile } from "$lib/profile.svelte";
  import Switch from "./Switch.svelte";

  // Whether a great play earns one of Ignitro's words over the table ($lib/cheers).
</script>

<Switch
  checked={profile.cheers}
  label={t("settings.cheers")}
  hint={t("settings.cheersHint")}
  onchange={(cheers) => updateProfile({ cheers })}
/>
