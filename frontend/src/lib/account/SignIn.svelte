<script lang="ts">
  import { APP_LOGO, APP_NAME } from "$lib/app";
  import { IN_APP } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
  import { log } from "$lib/log";
  import { theme } from "$lib/theme.svelte";
  import { account, signIn } from "./account.svelte";
  import { askInApp, drawButton } from "./google";
  import PrivacyLink from "./PrivacyLink.svelte";

  // The whole screen while nobody is signed in: the first time the app opens, and after signing out.
  // The layout shows it in place of the page, never over a game being played.
  let failed = $state(false);

  function fail(error: unknown) {
    log.warn("account.google_failed", { error: String(error) });
    failed = true;
  }
  async function enter(idToken: string) {
    failed = false;
    failed = !(await signIn(idToken));
  }
  async function askAndEnter() {
    failed = false;
    try {
      const idToken = await askInApp();
      if (idToken) await enter(idToken);
    } catch (error) {
      fail(error);
    }
  }
  /** The site's: Google draws it. */
  function googles(parent: HTMLElement) {
    drawButton(parent, enter).catch(fail);
  }
</script>

<main
  class="flex h-dvh items-center justify-center overflow-y-auto p-4 {theme.night
    ? 'theme-table'
    : ''}"
>
  <div
    class="m-auto w-full max-w-md space-y-5 rounded-2xl p-6 text-center shadow-2xl {theme.night
      ? 'table-panel'
      : 'bg-white'}"
  >
    <img
      src={APP_LOGO}
      alt={APP_NAME}
      width="254"
      height="72"
      class="mx-auto h-14 w-auto rounded-lg {theme.night ? 'bg-[#fbf3e0] px-3 py-1' : ''}"
    />
    <h1 class="text-2xl font-black">{t("account.enter")}</h1>
    <p>{t("account.why")}</p>
    {#if IN_APP}
      <button
        type="button"
        class="btn btn-primary min-h-12 w-full justify-center text-base"
        disabled={account.busy}
        onclick={askAndEnter}>{t("account.signIn")}</button
      >
    {:else}
      <div class="flex min-h-11 justify-center" {@attach googles}></div>
    {/if}
    <p role="status" class="font-semibold empty:hidden">
      {#if failed}{t("account.failed")}{:else if account.ended}{t(`account.${account.ended}`)}{/if}
    </p>
    <p class="text-sm text-slate-600">
      {t("account.privacy")}
      <PrivacyLink class="font-semibold underline" />
    </p>
  </div>
</main>
