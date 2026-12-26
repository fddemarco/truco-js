<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { profile, updateProfile } from "$lib/profile.svelte";
  import Switch from "./Switch.svelte";

  // Whether a game ends with the scene of its MVP ($lib/victory).
</script>

<Switch
  checked={profile.victories}
  label={t("settings.victories")}
  hint={t("settings.victoriesHint")}
  onchange={(victories) => updateProfile({ victories })}
/>
