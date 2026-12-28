<script lang="ts">
  import { untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { APP_LOGO, APP_NAME } from "$lib/app";
  import { flags } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
  import { renamePrice, tidy } from "$lib/profile/username";
  import { profile, updateProfile, USERNAME_MAX } from "$lib/profile.svelte";
  import { theme } from "$lib/theme.svelte";
  import CharacterPicker from "./CharacterPicker.svelte";

  // First visit: the player picks a username, the only time it is free, and a character before anything else.
  let name = $state(untrack(() => profile.name));
  let character = $state(untrack(() => profile.character));

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!tidy(name)) return;
    updateProfile({ name: tidy(name), character });
    // The first game is the story's, for whoever opened the app and not a link to somewhere in it.
    if (flags.story && ["/", "/truco"].includes(page.url.pathname)) void goto("/truco/story");
  }
</script>

<div
  class="fixed inset-0 z-50 flex overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-sm"
  role="dialog"
  aria-modal="true"
  aria-labelledby="welcome-title"
>
  <form
    class="m-auto w-full max-w-2xl space-y-5 rounded-2xl p-6 shadow-2xl {theme.night
      ? 'theme-table table-panel'
      : 'bg-white'}"
    onsubmit={submit}
  >
    <div class="flex flex-col items-center text-center">
      <img
        src={APP_LOGO}
        alt={APP_NAME}
        width="254"
        height="72"
        class="h-14 w-auto rounded-lg {theme.night ? 'bg-[#fbf3e0] px-3 py-1' : ''}"
      />
      <h1 id="welcome-title" class="mt-3 text-2xl font-black">{t("welcome.title")}</h1>
      <p class="text-sm text-slate-600">{t("welcome.intro")}</p>
    </div>
    <label class="block">
      <span class="text-sm font-semibold">{t("profile.name")}</span>
      <!-- svelte-ignore a11y_autofocus -->
      <input
        class="input mt-1 text-lg"
        name="name"
        maxlength={USERNAME_MAX}
        autocomplete="nickname"
        autofocus
        bind:value={name}
      />
      {#if renamePrice()}
        <span class="mt-1 block text-sm text-slate-600"
          >{t("profile.nameHint", { n: renamePrice() })}</span
        >
      {/if}
    </label>
    <div>
      <p class="mb-1 text-sm font-semibold">{t("profile.character")}</p>
      <CharacterPicker openOnly value={character} onChange={(c) => c && (character = c)} />
    </div>
    <button class="btn btn-primary w-full justify-center py-2 text-base" disabled={!tidy(name)}>
      {t("welcome.start")}
    </button>
  </form>
</div>
