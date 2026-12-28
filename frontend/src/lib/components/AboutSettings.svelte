<script lang="ts">
  import PrivacyLink from "$lib/account/PrivacyLink.svelte";
  import { COPYRIGHT } from "$lib/app";
  import { t } from "$lib/i18n.svelte";

  // Whose the app is, the privacy policy, and the way to the licences of what others made.
</script>

<div class="flex flex-wrap items-center justify-between gap-3">
  <p class="text-sm text-slate-700">{COPYRIGHT}. {t("about.rights")}</p>
  <div class="flex flex-wrap gap-2">
    <PrivacyLink class="btn" />
    <a class="btn" href="/licenses">{t("about.licenses")}</a>
  </div>
</div>
