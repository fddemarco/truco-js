<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
  import LearnHeader from "$lib/learn/LearnHeader.svelte";
  import LearnPath from "$lib/learn/LearnPath.svelte";
  import { LEVELS, TIERS } from "$lib/tutorial/levels";
  import { isLocked } from "$lib/tutorial/open";
  import { progress, resetProgress, stars } from "$lib/tutorial/progress.svelte";
  import { card } from "$lib/tutorial/truco";

  // Truco's path: four tiers of levels, each level a card of the deck, and then the seminar, whose
  // classes are numbered.
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
  const groups = $derived(
    TIERS.filter((tier) => LEVELS.some((level) => level.tier === tier)).map((tier) => ({
      id: tier,
      name: t(`learn.tier.${tier}` as MessageKey),
      locked: isLocked(tier) ? t("learn.seminar.locked") : undefined,
      levels: LEVELS.filter((level) => level.tier === tier).map((level, i) => ({
        id: level.id,
        title: level.title[i18n.locale],
        summary: level.summary[i18n.locale],
        card: level.card ? card(level.card) : undefined,
        mark: ROMAN[i],
        stars: progress.done[level.id] && stars(progress.done[level.id]),
      })),
    })),
  );
</script>

<section class="mx-auto max-w-3xl space-y-4">
  <LearnHeader title={t("learn.title")} back="/truco" backLabel="Truco" />
  <LearnPath {groups} base="/truco/learn" onreset={resetProgress} />
  <a
    href="/truco/learn/machete"
    class="btn flex min-h-12 items-center justify-center gap-2 text-base font-semibold"
    ><Icon name="notes" class="h-5 w-5 shrink-0" />{t("learn.cheats.title")}</a
  >
</section>
