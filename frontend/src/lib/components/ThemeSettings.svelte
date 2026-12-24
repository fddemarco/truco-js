<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { setTheme, theme, THEMES } from "$lib/theme.svelte";
</script>

<div class="flex flex-wrap gap-2" role="group" aria-label={t("settings.theme")}>
  {#each THEMES as choice (choice)}
    <button
      type="button"
      class="btn {theme.choice === choice ? 'btn-primary' : ''}"
      aria-pressed={theme.choice === choice}
      onclick={() => setTheme(choice)}>{t(`theme.${choice}`)}</button
    >
  {/each}
</div>
