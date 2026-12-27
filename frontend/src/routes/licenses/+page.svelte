<script lang="ts">
  import { marked } from "marked";
  import { onMount } from "svelte";
  import { COPYRIGHT } from "$lib/app";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { t } from "$lib/i18n.svelte";

  // The licences of what others made, which have to be given with the app. Every build writes the
  // file (scripts/licenses.mjs). One of the texts is over a megabyte: each is drawn once opened.
  interface License {
    name: string;
    /** The licence's short name; the notices written by hand say it in their text. */
    license?: string;
    text: string;
    markdown?: boolean;
  }
  let licenses = $state.raw<License[]>([]);
  let failed = $state(false);
  let open = $state<Record<string, boolean>>({});

  onMount(async () => {
    try {
      const response = await fetch("/licenses.json");
      if (!response.ok) throw new Error(`${response.status}`);
      licenses = await response.json();
    } catch {
      failed = true;
    }
  });
</script>

<article class="card space-y-4">
  <PageHeader
    title={t("about.licenses")}
    intro={t("about.licensesIntro")}
    back="/settings/game"
    backLabel={t("settings.title")}
  />
  {#if failed}<p role="alert">{t("about.licensesFailed")}</p>{/if}
  <ul class="divide-y divide-slate-200">
    {#each licenses as { name, license, text, markdown } (name)}
      <li>
        <details ontoggle={(e) => (open[name] = e.currentTarget.open)}>
          <summary class="min-h-11 cursor-pointer py-2.5 font-semibold text-slate-900">
            {name}
            {#if license}<span class="text-sm font-normal text-slate-600">· {license}</span>{/if}
          </summary>
          {#if open[name] && markdown}
            <!-- Our own files, from the build. -->
            <div class="prose prose-sm max-w-none pb-4 prose-h1:hidden break-words">
              {@html marked.parse(text)}
            </div>
          {:else if open[name]}
            <pre
              class="pb-4 font-sans text-sm break-words whitespace-pre-wrap text-slate-700">{text}</pre>
          {/if}
        </details>
      </li>
    {/each}
  </ul>
  <p class="text-sm text-slate-600">{COPYRIGHT}. {t("about.rights")}</p>
</article>
