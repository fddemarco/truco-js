<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { appScreen, dismissInstall, install } from "$lib/screen.svelte";
  import Icon from "./Icon.svelte";

  // The hub's offer to install the game on a phone: it then opens from its own icon, full
  // screen. Chrome's own prompt where there is one; on an iPhone or iPad, the steps (Safari
  // installs only from its share menu). "Not now" puts it away on this device.
</script>

{#if appScreen.canInstall}
  <section
    class="flex flex-wrap items-center gap-3 rounded-2xl bg-[rgb(247_239_220/0.96)] px-4 py-3 shadow-lg ring-1 ring-amber-900/10"
    aria-labelledby="install-title"
    data-testid="install-card"
  >
    <span
      class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-950/10 text-amber-950"
    >
      <Icon name="install" class="h-6 w-6" />
    </span>
    <div class="min-w-0 flex-1 basis-48">
      <h2 id="install-title" class="font-black text-amber-950">{t("screen.installTitle")}</h2>
      <p class="text-sm text-amber-900/80">
        {appScreen.prompt ? t("screen.installHint") : t("screen.installIos")}
      </p>
    </div>
    <div class="flex gap-2">
      {#if appScreen.prompt}
        <button
          type="button"
          class="rounded-xl bg-amber-400 px-4 py-2 font-black text-amber-950 shadow hover:bg-amber-300"
          onclick={() => void install()}>{t("screen.install")}</button
        >
      {/if}
      <button
        type="button"
        class="rounded-xl px-3 py-2 font-semibold text-amber-900 hover:bg-amber-950/10"
        onclick={dismissInstall}>{t("screen.notNow")}</button
      >
    </div>
  </section>
{/if}
