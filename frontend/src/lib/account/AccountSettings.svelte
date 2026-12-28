<script lang="ts">
  import { IN_APP } from "$lib/flags";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { log } from "$lib/log";
  import { account, erase, signIn, signOut, type SignedIn } from "./account.svelte";
  import { askInApp, drawButton } from "./google";

  // Signing in and out, and deleting the account, which Google Play asks to have in sight. Playing
  // never needs one, and this says so.
  let said = $state<MessageKey | null>(null);
  let erasing = $state(false);

  const SAID: Record<SignedIn, MessageKey> = {
    imported: "account.imported",
    kept: "account.kept",
    failed: "account.failed",
  };
  async function enter(idToken: string) {
    said = SAID[await signIn(idToken)];
  }
  async function askAndEnter() {
    said = null;
    try {
      const idToken = await askInApp();
      if (idToken) await enter(idToken);
    } catch (error) {
      log.warn("account.google_failed", { error: String(error) });
      said = "account.failed";
    }
  }
  async function leave() {
    await signOut();
    said = null;
  }
  async function eraseIt() {
    said = (await erase()) ? "account.erased" : "account.eraseFailed";
    erasing = false;
  }
  /** The site's: Google draws it. */
  function googles(parent: HTMLElement) {
    drawButton(parent, enter).catch((error) => {
      log.warn("account.google_failed", { error: String(error) });
      said = "account.failed";
    });
  }
</script>

<div class="space-y-3 text-sm">
  {#if !account.token}
    <p>{t("account.why")}</p>
    <p class="text-slate-500">{t("account.privacy")}</p>
    {#if IN_APP}
      <button
        type="button"
        class="btn min-h-12 justify-center text-base"
        disabled={account.busy}
        onclick={askAndEnter}>{t("account.signIn")}</button
      >
    {:else}
      <div class="min-h-11" {@attach googles}></div>
    {/if}
  {:else if erasing}
    <p class="font-semibold">{t("account.eraseSure")}</p>
    <div class="flex flex-wrap gap-2">
      <button
        type="button"
        class="btn min-h-11 border-red-700 bg-red-700 text-white hover:bg-red-800"
        disabled={account.busy}
        onclick={eraseIt}>{t("account.eraseDo")}</button
      >
      <button type="button" class="btn min-h-11" onclick={() => (erasing = false)}
        >{t("account.eraseNo")}</button
      >
    </div>
  {:else}
    <p>{t("account.in")}</p>
    <div class="flex flex-wrap gap-2">
      <button type="button" class="btn min-h-11" disabled={account.busy} onclick={leave}
        >{t("account.signOut")}</button
      >
      <button type="button" class="btn min-h-11" onclick={() => (erasing = true)}
        >{t("account.erase")}</button
      >
    </div>
  {/if}
  <p role="status" class="font-semibold empty:hidden">
    {#if said}{t(said)}{:else if account.trouble === "over"}{t("account.over")}{/if}
  </p>
</div>
