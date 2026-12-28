<script lang="ts">
  import { IN_APP } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
  import { SERVER } from "./token";

  // The privacy policy, a page of the server's: Google Play asks for a link to it in the app. In a
  // phone's app without a server nothing is kept anywhere, and there is no page.
  let { class: cls = "" }: { class?: string } = $props();
</script>

{#if !IN_APP || SERVER.url}
  <a class={cls} href="{SERVER.url}/api/privacy" target="_blank" rel="noopener"
    >{t("about.privacy")}</a
  >
{/if}
