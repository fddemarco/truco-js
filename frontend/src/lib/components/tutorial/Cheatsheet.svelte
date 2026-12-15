<script lang="ts">
  import { marked } from "marked";
  import { i18n, t } from "$lib/i18n.svelte";
  import type { StatKey, Text } from "$lib/tutorial/levels";
  import TutorialStat from "./TutorialStat.svelte";

  /**
   * The tutorial's machete: the probability tables and formulas of the strategy level on one
   * page, to look up mid-lesson (inside a lesson) or from the learning path.
   */
  const l = (es: string, en: string): Text => ({ es, en });
  const md = (text: Text) => marked.parseInline(text[i18n.locale]) as string;

  const TABLES: [StatKey, Text][] = [
    ["tantoTable", l("Tanto: chance de tener al menos", "Tanto: chance of at least")],
    ["cardOdds", l("Cartas", "Cards")],
    ["breakEven", l("¿Quiero o no quiero?", "Quiero or no quiero?")],
    ["bluff", l("Faroles", "Bluffs")],
  ];

  const FORMULAS: [Text, Text][] = [
    [
      l("Tanto (11.1)", "Tanto (11.1)"),
      l(
        "Dos del mismo palo: **20 + las dos cartas** (figuras valen 0). Si no: la carta más alta (0 a 7).",
        "Two of a suit: **20 + both cards** (face cards count 0). Otherwise: the highest card (0 to 7).",
      ),
    ],
    [
      l("Querer", "Accepting"),
      l(
        "Conviene si tu chance de ganar supera **(Q − N) / 2Q** (Q = querido, N = no querido).",
        "Pays when your chance of winning is above **(Q − N) / 2Q** (Q = querido, N = no querido).",
      ),
    ],
    [
      l("Farol", "Bluff"),
      l(
        "Con una mano que no gana, cantar conviene si el rival no quiere más seguido que **(Q − B) / (Q + N)** (B = lo que valía la mano antes).",
        "With a hand that can't win, singing pays when the rival refuses more often than **(Q − B) / (Q + N)** (B = what the mano was worth before).",
      ),
    ],
    [
      l("Que se reparta una carta", "A card being dealt"),
      l(
        "Al menos una de **k** cartas entre **n** repartidas: **1 − C(40 − k, n) / C(40, n)**. Una carta dada: n / 40 (tu mano 3, 1 v 1 6, 3 v 3 18).",
        "At least one of **k** cards among **n** dealt: **1 − C(40 − k, n) / C(40, n)**. One given card: n / 40 (your hand 3, 1 v 1 6, 3 v 3 18).",
      ),
    ],
    [
      l("Al menos m en tu mano", "At least m in your hand"),
      l(
        "De **k** cartas buscadas: **Σ (i ≥ m) C(k, i) · C(40 − k, 3 − i) / C(40, 3)**, con C(40, 3) = 9.880 manos.",
        "Out of **k** wanted cards: **Σ (i ≥ m) C(k, i) · C(40 − k, 3 − i) / C(40, 3)**, with C(40, 3) = 9,880 hands.",
      ),
    ],
    [
      l("Alguno de r rivales", "Any of r rivals"),
      l(
        "Si una mano tiene chance **p**: **1 − (1 − p)^r** (aproximado: las manos no son del todo independientes).",
        "If one hand has chance **p**: **1 − (1 − p)^r** (approximate: hands aren't quite independent).",
      ),
    ],
  ];
</script>

<div class="space-y-5" data-testid="cheatsheet">
  <section class="space-y-2">
    <h2 class="text-lg font-bold">{t("learn.cheats.formulas")}</h2>
    <dl class="felt-inset space-y-2 rounded-xl p-3 text-sm">
      {#each FORMULAS as [name, body] (name.en)}
        <div>
          <dt class="font-semibold text-amber-200">{name[i18n.locale]}</dt>
          <dd class="text-amber-50/90">{@html md(body)}</dd>
        </div>
      {/each}
    </dl>
  </section>
  {#each TABLES as [stat, title] (stat)}
    <section class="space-y-2">
      <h2 class="text-lg font-bold">{title[i18n.locale]}</h2>
      <TutorialStat {stat} />
    </section>
  {/each}
</div>
