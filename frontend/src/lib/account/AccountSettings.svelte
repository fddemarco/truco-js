<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { account, erase, signOut } from "./account.svelte";

  // Signing out, and deleting the account, which Google Play asks to have in sight. After either,
  // SignIn.svelte takes the screen.
  let erasing = $state(false);
  let failed = $state(false);

  async function eraseIt() {
    failed = !(await erase());
    erasing = false;
  }
</script>

<div class="space-y-3 text-sm">
  {#if erasing}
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
      <button type="button" class="btn min-h-11" disabled={account.busy} onclick={signOut}
        >{t("account.signOut")}</button
      >
      <button type="button" class="btn min-h-11" onclick={() => (erasing = true)}
        >{t("account.erase")}</button
      >
    </div>
  {/if}
  <p role="status" class="font-semibold empty:hidden">
    {#if failed}{t("account.eraseFailed")}{/if}
  </p>
</div>
