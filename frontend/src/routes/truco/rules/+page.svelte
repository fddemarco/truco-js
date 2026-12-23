<script lang="ts">
  import HowToPlay from "$lib/components/HowToPlay.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import { SECTIONS } from "$lib/rules";
</script>

<!-- Someone new gets the controls and the examples first; the official text is below, by topic. -->
<section class="card mb-6 space-y-4">
  <h1 class="text-2xl font-black">{t("settings.howto")}</h1>
  <HowToPlay link={false} />
</section>

<section class="card">
  <h2 class="text-xl font-semibold">{t("rules.title")}</h2>
  <p class="mt-1 text-sm text-slate-600">{t("rules.intro")}</p>
  <ol class="mt-4 grid gap-3 sm:grid-cols-2">
    {#each SECTIONS as section (section.slug)}
      <li>
        <a
          href="/truco/rules/{section.slug}"
          class="block rounded-md border border-slate-200 p-3 hover:border-indigo-300 hover:bg-indigo-50"
        >
          <span class="font-medium">{section.title[i18n.locale]}</span>
          <span class="block text-xs text-slate-600">
            {t("rules.chapters")}
            {section.chapters}
          </span>
        </a>
      </li>
    {/each}
  </ol>
  <p class="mt-4 text-xs text-slate-600">{t("rules.source")}</p>
</section>
