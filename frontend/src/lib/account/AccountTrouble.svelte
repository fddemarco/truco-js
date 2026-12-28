<script lang="ts">
  import { onDestroy } from "svelte";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { account, type Trouble } from "./account.svelte";

  // Why it wasn't paid from the player's account, under each button that spends fósforos.
  const SAID: Record<Trouble, MessageKey> = {
    offline: "account.offline",
    refused: "account.refused",
    over: "account.over",
  };
  // It is about one payment: elsewhere there is nothing to say. Being signed out goes on.
  onDestroy(() => {
    if (account.trouble !== "over") account.trouble = null;
  });
</script>

{#if account.trouble}
  <p class="text-center text-sm text-red-300" role="alert">{t(SAID[account.trouble])}</p>
{/if}
