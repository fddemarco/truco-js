<script lang="ts">
  import { untrack } from "svelte";
  import AccountTrouble from "$lib/account/AccountTrouble.svelte";
  import { t } from "$lib/i18n.svelte";
  import { profile, USERNAME_MAX } from "$lib/profile.svelte";
  import Sheet from "$lib/setup/Sheet.svelte";
  import { closeSheets } from "$lib/setup/sheets";
  import Matchsticks from "$lib/shop/Matchsticks.svelte";
  import { isDimmed, offeredFor } from "$lib/shop/short";
  import { rename, renamePrice, tidy, usernamePrice } from "./username";

  // Another username, with what it costs on its button: pressing it is the only question asked.
  let name = $state(untrack(() => profile.name));
  const price = $derived(usernamePrice());
  const same = $derived(!tidy(name) || tidy(name) === profile.name);

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (offeredFor(price)) return;
    if (await rename(name)) closeSheets();
  }
</script>

<Sheet title={t("profile.rename")} onClose={closeSheets}>
  <form id="username" class="space-y-3" onsubmit={submit}>
    <label class="block">
      <span class="text-sm font-semibold">{t("profile.name")}</span>
      <input
        class="input mt-1 min-h-12 w-full text-lg"
        name="username"
        maxlength={USERNAME_MAX}
        autocomplete="nickname"
        bind:value={name}
      />
    </label>
    {#if price}
      <p class="text-sm">{t("profile.renameNext", { n: renamePrice(1) })}</p>
    {/if}
  </form>
  {#snippet footer()}
    <div class="grid gap-2 pb-[env(safe-area-inset-bottom)]">
      <button
        form="username"
        class="btn btn-primary min-h-12 items-center justify-center gap-3 text-base"
        disabled={same || isDimmed(price)}
        >{t("profile.renameDo")}{#if price}<Matchsticks n={price} />{/if}</button
      >
      <AccountTrouble />
    </div>
  {/snippet}
</Sheet>
