<script lang="ts">
  import { i18n, LOCALE_NAMES, LOCALES, setLocale, t } from "$lib/i18n.svelte";
</script>

<div class="flex gap-2" role="group" aria-label={t("lang.label")}>
  {#each LOCALES as locale (locale)}
    <button
      class="btn {i18n.locale === locale ? 'btn-primary' : ''}"
      aria-pressed={i18n.locale === locale}
      lang={locale}
      onclick={() => setLocale(locale)}
    >
      {LOCALE_NAMES[locale]}
    </button>
  {/each}
</div>
