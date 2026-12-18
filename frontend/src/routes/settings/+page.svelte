<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { avatarPortrait, CHARACTER_NAMES } from "$lib/avatar/avatar";
  import MenuList from "$lib/components/MenuList.svelte";
  import MenuRow from "$lib/components/MenuRow.svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
  import { legacySettingsTab, SETTINGS_GROUPS, SETTINGS_ICONS, settingsSummary } from "$lib/menu";
  import { profile } from "$lib/profile.svelte";

  // The hub: one row per page, each saying what it is set to now. The detail is a tap away,
  // and only for whoever wants it. Bots are set up with a new game, never here.
  onMount(() => {
    // Old links (?tab=keys...) land on their page.
    const legacy = legacySettingsTab(page.url.searchParams.get("tab"));
    if (legacy) goto(`/settings/${legacy}`, { replaceState: true });
  });
</script>

{#snippet portrait()}
  <img
    src={avatarPortrait(profile.character)}
    alt={CHARACTER_NAMES[profile.character]}
    class="h-10 w-10 shrink-0 rounded-full bg-slate-100 object-cover"
  />
{/snippet}

<div class="mx-auto max-w-2xl space-y-6">
  <PageHeader title={t("settings.title")} back="/" backLabel={t("nav.home")} />

  {#each SETTINGS_GROUPS as group (group.title)}
    <MenuList title={t(group.title)}>
      {#each group.sections as id (id)}
        <MenuRow
          title={t(`settings.${id}` as MessageKey)}
          hint={settingsSummary(id, profile, i18n.locale, t)}
          icon={SETTINGS_ICONS[id]}
          href="/settings/{id}"
          lead={id === "profile" ? portrait : undefined}
        />
      {/each}
      {#if group.title === "settings.group.help"}
        <MenuRow
          title={t("nav.rules")}
          hint={t("home.rulesHint")}
          icon="book"
          href="/truco/rules"
        />
      {/if}
    </MenuList>
  {/each}
</div>
