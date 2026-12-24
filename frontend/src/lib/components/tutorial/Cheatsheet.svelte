<script lang="ts">
  import "katex/dist/katex.min.css";
  import { i18n, t } from "$lib/i18n.svelte";
  import type { StatKey, Text } from "$lib/tutorial/levels";
  import { lessonMarkdown } from "$lib/tutorial/markdown";
  import { THUMBS } from "$lib/tutorial/thumbs";
  import Pick from "./charts/Pick.svelte";
  import TutorialStat from "./TutorialStat.svelte";

  /**
   * The tutorial's machete, to look a formula up mid-lesson or from the path: one entry at a
   * time, its formula over the chart it draws. The first entry is every quick count together.
   */
  const l = (es: string, en: string): Text => ({ es, en });
  const md = (text: Text) => lessonMarkdown(text[i18n.locale]);
  const tex = String.raw;

  const ENTRIES: { stat: StatKey; name: Text; body: Text }[] = [
    {
      stat: "breakEven",
      name: l("Querer", "Accepting"),
      body: l(
        tex`Quiero si tu chance de ganar supera $$p^* = \frac{Q - N}{2Q}$$ $Q$: querido. $N$: no querido.`,
        tex`Quiero when your chance of winning is above $$p^* = \frac{Q - N}{2Q}$$ $Q$: querido. $N$: no querido.`,
      ),
    },
    {
      stat: "bluff",
      name: l("Farol", "Bluff"),
      body: l(
        tex`Farol si el rival no quiere más seguido que $$f^* = \frac{Q - B}{Q + N}$$ $B$: lo que ya valía la mano.`,
        tex`Bluff when the rival refuses more often than $$f^* = \frac{Q - B}{Q + N}$$ $B$: what the mano was already worth.`,
      ),
    },
    {
      stat: "singMap",
      name: l("Cantar o callar", "Sing or stay quiet"),
      body: l(
        tex`Con chance $p$ de ganar y $f$ de que no quiera, cantá si $$fN + (1 - f)(2p - 1)Q > (2p - 1)B$$`,
        tex`With a chance $p$ of winning and $f$ that they refuse, sing if $$fN + (1 - f)(2p - 1)Q > (2p - 1)B$$`,
      ),
    },
    {
      stat: "envidoOdds",
      name: l("Leer un canto", "Reading a canto"),
      body: l(
        tex`El tanto $t$ del rival después de su canto $c$: $$P(t \mid c) = \frac{P(c \mid t)\,P(t)}{\sum_s P(c \mid s)\,P(s)}$$`,
        tex`The rival's tanto $t$ after their canto $c$: $$P(t \mid c) = \frac{P(c \mid t)\,P(t)}{\sum_s P(c \mid s)\,P(s)}$$`,
      ),
    },
    {
      stat: "score",
      name: l("Tanteador", "Score"),
      body: l(
        tex`Quiero desde $$p^* = \frac{W_{nq} - W_-}{W_+ - W_-}$$ $W$: tu chance de ganar el partido si no querés, si perdés o si ganás.`,
        tex`Quiero from $$p^* = \frac{W_{nq} - W_-}{W_+ - W_-}$$ $W$: your chance of winning the partido if you refuse, lose or win.`,
      ),
    },
    {
      stat: "equilibrium",
      name: l("Equilibrio", "Equilibrium"),
      body: l(
        tex`Faroles entre tus cantos, y cuánto querer como mínimo: $$x^* = \frac{Q - N}{2Q} \qquad a^* = \frac{N + B}{Q + N}$$`,
        tex`Bluffs among your cantos, and how often to accept at least: $$x^* = \frac{Q - N}{2Q} \qquad a^* = \frac{N + B}{Q + N}$$`,
      ),
    },
    {
      stat: "tantoChart",
      name: l("Tanto", "Tanto"),
      body: l(
        "Dos del mismo palo: **20 más las dos cartas**, y las figuras valen 0. Si no, tu carta más alta.",
        "Two of a suit: **20 plus both cards**, and face cards count 0. Otherwise, your highest card.",
      ),
    },
    {
      stat: "manoPie",
      name: l("Mano y pie", "Mano and pie"),
      body: l(
        tex`El mano gana los empates. Con tanto $t$, ganás con $P(T \le t)$ de mano y $P(T < t)$ de pie.`,
        tex`The mano wins ties. With tanto $t$, you win with $P(T \le t)$ as mano and $P(T < t)$ as pie.`,
      ),
    },
    {
      stat: "tantoRivals",
      name: l("Varios rivales", "Several rivals"),
      body: l(
        tex`Si un rival te gana con chance $p$, alguno de $r$ te gana con $$1 - (1 - p)^r$$`,
        tex`If one rival beats you with chance $p$, any of $r$ beats you with $$1 - (1 - p)^r$$`,
      ),
    },
    {
      stat: "cardOdds",
      name: l("Cartas", "Cards"),
      body: l(
        tex`Al menos una de $k$ cartas en tu mano: $$1 - \binom{40 - k}{3} \Big/ \binom{40}{3}$$`,
        tex`At least one of $k$ cards in your hand: $$1 - \binom{40 - k}{3} \Big/ \binom{40}{3}$$`,
      ),
    },
  ];

  let at = $state(0);
  const entry = $derived(at === 0 ? undefined : ENTRIES[at - 1]);
</script>

<div class="space-y-4" data-testid="cheatsheet">
  <Pick
    label={t("learn.cheats.title")}
    options={[t("learn.thumbs"), ...ENTRIES.map((e) => e.name[i18n.locale])]}
    bind:value={at}
  />
  {#if entry}
    <section class="space-y-3">
      <h2 class="text-xl font-black text-amber-200">{entry.name[i18n.locale]}</h2>
      <div class="lesson-text text-amber-50/90">{@html md(entry.body)}</div>
      {#key entry.stat}<TutorialStat stat={entry.stat} />{/key}
    </section>
  {:else}
    <dl class="space-y-3" data-testid="thumbs">
      {#each THUMBS as thumb (thumb.name.en)}
        <div>
          <dt class="font-bold text-amber-200">{thumb.name[i18n.locale]}</dt>
          <dd class="text-amber-50/90">{@html md(thumb.text)}</dd>
        </div>
      {/each}
    </dl>
  {/if}
</div>
