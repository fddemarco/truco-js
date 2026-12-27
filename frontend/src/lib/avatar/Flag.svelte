<script lang="ts">
  import { i18n } from "$lib/i18n.svelte";
  import type { Country } from "./avatar";

  /** A country's flag, as tall as the text beside it. Its name is what a screen reader says. */
  let { country }: { country: Country } = $props();

  const name = $derived(
    new Intl.DisplayNames(i18n.locale, { type: "region" }).of(country.toUpperCase()) ?? country,
  );
</script>

<img
  src="/ui/flags/{country}.svg"
  alt={name}
  title={name}
  class="inline-block h-[0.8em] w-[1.2em] shrink-0 rounded-[0.12em] align-baseline ring-1 ring-black/25"
/>
