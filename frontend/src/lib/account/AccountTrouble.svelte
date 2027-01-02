<script lang="ts">
  import { onDestroy } from "svelte";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { account, type Trouble } from "./account.svelte";

  // Why it wasn't paid from the player's account, under each button that spends matchsticks.
  const SAID: Record<Trouble, MessageKey> = {
    offline: "account.offline",
    refused: "account.refused",
  };
  // It is about one payment: elsewhere there is nothing to say.
  onDestroy(() => void (account.trouble = null));
</script>

{#if account.trouble}
  <p class="text-center text-sm text-red-300" role="alert">{t(SAID[account.trouble])}</p>
{/if}
