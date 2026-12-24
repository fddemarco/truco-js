<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
  import LearnHeader from "$lib/learn/LearnHeader.svelte";
  import LearnPath from "$lib/learn/LearnPath.svelte";
  import { LEVELS, TIERS } from "$lib/tutorial/levels";
  import { progress, resetProgress, stars } from "$lib/tutorial/progress.svelte";
  import { card } from "$lib/tutorial/truco";

  // Truco's path: four tiers of levels, each level a card of the deck.
  const groups = $derived(
    TIERS.map((tier) => ({
      id: tier,
      name: t(`learn.tier.${tier}` as MessageKey),
      levels: LEVELS.filter((level) => level.tier === tier).map((level) => ({
        id: level.id,
        title: level.title[i18n.locale],
        summary: level.summary[i18n.locale],
        card: card(level.card),
        stars: progress.done[level.id] && stars(progress.done[level.id]),
      })),
    })),
  );
  const EXTRAS = [
    { href: "/truco/learn/machete", icon: "notes", name: "learn.cheats.title" },
    { href: "/truco/learn/asistido", icon: "bot", name: "learn.assisted.title" },
  ] as const;
</script>

<section class="mx-auto max-w-3xl space-y-4">
  <LearnHeader title={t("learn.title")} back="/truco" backLabel="Truco" />
  <LearnPath {groups} base="/truco/learn" onreset={resetProgress} />
  <nav class="grid grid-cols-2 gap-3" aria-label={t("learn.extras")}>
    {#each EXTRAS as { href, icon, name } (href)}
      <a {href} class="btn flex min-h-12 items-center justify-center gap-2 text-base font-semibold"
        ><Icon name={icon} class="h-5 w-5 shrink-0" />{t(name)}</a
      >
    {/each}
  </nav>
</section>
