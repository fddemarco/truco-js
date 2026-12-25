<script lang="ts">
  import { i18n, LOCALE_NAMES, LOCALES, setLocale, t } from "$lib/i18n.svelte";

  // The language at a glance in a home screen's corner: ES | EN, the current one lit. Each is
  // named in its own language, so a player who can't read the other one still finds theirs (after
  // the two letters shown: a button's name has to hold what it says on screen).
  // The full picker is in the settings (LanguageSettings).
</script>

<div
  class="flex h-10 shrink-0 items-center rounded-full bg-slate-950/45 p-1 backdrop-blur"
  role="group"
  aria-label={t("lang.label")}
>
  {#each LOCALES as locale (locale)}
    <button
      type="button"
      class="h-8 min-w-8 rounded-full px-2 text-xs font-bold tracking-wide uppercase transition {i18n.locale ===
      locale
        ? 'bg-white text-slate-950 shadow'
        : 'text-white/85 hover:bg-white/15 hover:text-white'}"
      lang={locale}
      aria-label="{locale.toUpperCase()}, {LOCALE_NAMES[locale]}"
      title={LOCALE_NAMES[locale]}
      aria-pressed={i18n.locale === locale}
      onclick={() => setLocale(locale)}>{locale}</button
    >
  {/each}
</div>
