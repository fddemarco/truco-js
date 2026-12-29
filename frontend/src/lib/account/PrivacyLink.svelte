<script lang="ts">
  import { i18n, t, type Locale } from "$lib/i18n.svelte";

  // The privacy policy, a page of the public site (the ignitro-web repository): Google Play asks for
  // a link to it in every app, whatever it keeps.
  let { class: cls = "" }: { class?: string } = $props();

  const POLICY: Record<Locale, string> = {
    es: "https://fddemarco.github.io/ignitro-web/privacidad/",
    en: "https://fddemarco.github.io/ignitro-web/en/privacy/",
  };
</script>

<a class={cls} href={POLICY[i18n.locale]} target="_blank" rel="noopener">{t("about.privacy")}</a>
