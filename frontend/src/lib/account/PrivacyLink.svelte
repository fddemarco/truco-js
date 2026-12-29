<script lang="ts">
  import { IN_APP } from "$lib/flags";
  import { i18n, t, type Locale } from "$lib/i18n.svelte";
  import { SERVER } from "./token";

  // The privacy policy, a page of the public site (the ignitro-web repository): Google Play asks for
  // a link to it in the app. In a phone's app without a server nothing is kept anywhere, and the
  // policy is about what a server keeps.
  let { class: cls = "" }: { class?: string } = $props();

  const POLICY: Record<Locale, string> = {
    es: "https://fddemarco.github.io/ignitro-web/privacidad/",
    en: "https://fddemarco.github.io/ignitro-web/en/privacy/",
  };
</script>

{#if !IN_APP || SERVER.url}
  <a class={cls} href={POLICY[i18n.locale]} target="_blank" rel="noopener">{t("about.privacy")}</a>
{/if}
