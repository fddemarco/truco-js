<script lang="ts">
  import "katex/dist/katex.min.css";
  import { i18n, t } from "$lib/i18n.svelte";
  import type { StatKey, Text } from "$lib/tutorial/levels";
  import { lessonMarkdown } from "$lib/tutorial/markdown";
  import TutorialStat from "./TutorialStat.svelte";

  /**
   * The tutorial's machete: the formulas that decide a move with their charts, then the rest of
   * the formulas and the probability tables, on one page, to look up mid-lesson (inside a lesson) or from the learning path.
   */
  const l = (es: string, en: string): Text => ({ es, en });
  const md = (text: Text) => lessonMarkdown(text[i18n.locale]);
  const tex = String.raw;

  /** The formulas that decide a move, each over the chart that shows where it changes its mind. */
  const DECISIONS: { stat: StatKey; name: Text; body: Text }[] = [
    {
      stat: "breakEven",
      name: l("Querer", "Accepting"),
      body: l(
        tex`Conviene si tu chance de ganar supera $p^* = \frac{Q - N}{2Q}$ ($Q$ querido, $N$ no querido).`,
        tex`Pays when your chance of winning is above $p^* = \frac{Q - N}{2Q}$ ($Q$ querido, $N$ no querido).`,
      ),
    },
    {
      stat: "bluff",
      name: l("Farol", "Bluff"),
      body: l(
        tex`Con una mano que no gana, cantar conviene si el rival no quiere más seguido que $f^* = \frac{Q - B}{Q + N}$ ($B$ lo que valía la mano antes).`,
        tex`With a hand that can't win, singing pays when the rival refuses more often than $f^* = \frac{Q - B}{Q + N}$ ($B$ what the mano was worth before).`,
      ),
    },
    {
      stat: "singMap",
      name: l("Cantar o callar", "Sing or stay quiet"),
      body: l(
        tex`Las dos juntas: con chance $p$ si quiere y $f$ de que no quiera, cantá si $fN + (1 - f)(2p - 1)Q > (2p - 1)B$.`,
        tex`Both together: with chance $p$ if they accept and $f$ that they refuse, sing if $fN + (1 - f)(2p - 1)Q > (2p - 1)B$.`,
      ),
    },
    {
      stat: "envidoOdds",
      name: l("Bayes sobre un canto", "Bayes on a canto"),
      body: l(
        tex`$P(t \mid c) = \frac{P(c \mid t)\,P(t)}{\sum_s P(c \mid s)\,P(s)}$: el tanto del rival después de su canto.`,
        tex`$P(t \mid c) = \frac{P(c \mid t)\,P(t)}{\sum_s P(c \mid s)\,P(s)}$: the rival's tanto after their canto.`,
      ),
    },
    {
      stat: "score",
      name: l("Querer, en chance de partido", "Accepting, in partido equity"),
      body: l(
        tex`$p^* = \frac{W_{nq} - W_-}{W_+ - W_-}$, con $W$ tu chance de ganar el partido después de no querer, perder o ganar. Falta envido en malas: $p^* = W_{nq}$.`,
        tex`$p^* = \frac{W_{nq} - W_-}{W_+ - W_-}$, with $W$ your chance of winning the partido after refusing, losing or winning. Falta envido in malas: $p^* = W_{nq}$.`,
      ),
    },
    {
      stat: "equilibrium",
      name: l("Equilibrio del farol", "Bluffing equilibrium"),
      body: l(
        tex`Faroles entre los cantos: $x^* = \frac{Q - N}{2Q}$. Querer al menos $1 - f^* = \frac{N + B}{Q + N}$ de las veces.`,
        tex`Bluffs among cantos: $x^* = \frac{Q - N}{2Q}$. Accept at least $1 - f^* = \frac{N + B}{Q + N}$ of the time.`,
      ),
    },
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
      l("Que se reparta una carta", "A card being dealt"),
      l(
        tex`Al menos una de $k$ cartas entre $n$ repartidas: $1 - \binom{40 - k}{n} / \binom{40}{n}$. Una carta dada: $n / 40$ (tu mano 3, 1 v 1 6, 3 v 3 18).`,
        tex`At least one of $k$ cards among $n$ dealt: $1 - \binom{40 - k}{n} / \binom{40}{n}$. One given card: $n / 40$ (your hand 3, 1 v 1 6, 3 v 3 18).`,
      ),
    ],
    [
      l("Al menos m en tu mano", "At least m in your hand"),
      l(
        tex`De $k$ cartas buscadas: $\sum_{i \ge m} \binom{k}{i} \binom{40 - k}{3 - i} / \binom{40}{3}$, con $\binom{40}{3} = 9880$ manos.`,
        tex`Out of $k$ wanted cards: $\sum_{i \ge m} \binom{k}{i} \binom{40 - k}{3 - i} / \binom{40}{3}$, with $\binom{40}{3} = 9880$ hands.`,
      ),
    ],
    [
      l("Alguno de r rivales", "Any of r rivals"),
      l(
        tex`Si una mano tiene chance $p$: $1 - (1 - p)^r$ (aproximado: las manos no son del todo independientes).`,
        tex`If one hand has chance $p$: $1 - (1 - p)^r$ (approximate: hands aren't quite independent).`,
      ),
    ],
  ];

  const TABLES: [StatKey, Text][] = [
    ["tantoTable", l("Tanto: chance de tener al menos", "Tanto: chance of at least")],
    ["cardOdds", l("Cartas", "Cards")],
  ];
</script>

<div class="space-y-5" data-testid="cheatsheet">
  <nav class="flex flex-wrap gap-1.5" aria-label={t("learn.cheats.title")}>
    {#each DECISIONS as { stat, name } (stat)}
      <a
        class="flex min-h-9 items-center rounded-lg border border-amber-100/25 bg-black/25 px-3 text-xs font-semibold hover:border-amber-300"
        href="#machete-{stat}">{name[i18n.locale]}</a
      >
    {/each}
  </nav>
  {#each DECISIONS as { stat, name, body } (stat)}
    <section class="scroll-mt-4 space-y-2" id="machete-{stat}">
      <h2 class="text-lg font-bold">{name[i18n.locale]}</h2>
      <p class="text-sm text-amber-50/90">{@html md(body)}</p>
      <TutorialStat {stat} />
    </section>
  {/each}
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
